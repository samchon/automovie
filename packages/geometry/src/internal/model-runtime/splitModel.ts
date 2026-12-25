import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieCompiledModel,
  IAutoMovieModel,
  IAutoMovieModelBrokenRequest,
  IAutoMovieModelBrokenSample,
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { couplingLeaders } from "../articulated-rig/couplingLeaders";
import { preparePhysicalInertiaTensor } from "../physical-inertia/preparePhysicalInertiaTensor";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { multiply } from "../rotation/quaternion";
import { add, scale } from "../vectors/vector3";
import type { IModelRecord } from "./IModelRecord";
import { invertFrame } from "./invertFrame";
import { modelImpact } from "./modelImpact";
import type { poseModel } from "./poseModel";

export function splitModel(
  record: IModelRecord, posed: ReturnType<ReturnType<typeof poseModel>>, hit: IAutoMovieModelBrokenRequest["hit"],
  scenes?: true,
): IAutoMovieModelBrokenSample {
  const { model } = record;
  const threshold = model.contact?.fracture;
  if (hit.energy < 0) throw new RangeError("Negative impact energy");
  if (threshold === undefined) return { type: "broken", split: null };
  if (threshold <= 0) throw new RangeError("Invalid fracture energy");
  if (hit.energy < threshold) return { type: "broken", split: null };
  if (!model.fractures.length) throw new RangeError("Missing fracture layout");
  const parts: Map<string, number> = new Map();
  const sites: Map<string, number> = new Map();
  const groups = Array.from({ length: model.fractures.length + 1 }, () => ({
    parts: new Array<IAutoMovieModelPart>(),
    sites: new Array<IAutoMovieCompiledModel["affordances"][number]>(),
    rows: new Array<IAutoMovieCombinePhysicalMassProperties.IPart>(),
  }));
  for (const [i, fragment] of model.fractures.entries()) {
    for (const id of fragment.parts) parts.set(id, i + 1);
    for (const id of fragment.affordances ?? []) sites.set(id, i + 1);
  }
  for (const site of posed.affordances) {
    const index: number = sites.get(site.id) ?? 0;
    const { rides, ...free } = site;
    const carried = rides && (sites.get(rides) ?? 0) === index ? { rides } : {};
    if (free.kind === undefined) groups[index]!.sites.push({ ...free, ...carried });
    else {
      const { follows, parts: driven, ...joint } = free;
      groups[index]!.sites.push({
        ...joint,
        ...carried,
        ...(follows && couplingLeaders(follows).every((id) => (sites.get(id) ?? 0) === index) ? { follows } : {}),
        ...(driven ? { parts: driven.filter((id) => (parts.get(id) ?? 0) === index) } : {}),
      });
    }
  }
  for (const [i, part] of posed.parts.entries()) {
    const group = groups[parts.get(part.id) ?? 0]!;
    group.parts.push(part);
    if (!Object.hasOwn(record.moments, part.id)) continue;
    const row = record.moments[part.id]!;
    const rest = model.parts[i]!;
    if (part === rest) group.rows.push(row);
    else {
      const frame: IAutoMovieTransform = compose(
        part.transform ?? identity(),
        invertFrame(rest.transform ?? identity()),
      );
      group.rows.push({
        ...row,
        centerOfMass: preparePoint({ position: frame.translation, rotation: frame.rotation })(
          row.centerOfMass,
        ),
        inertiaRotation: multiply(frame.rotation, row.inertiaRotation),
      });
    }
  }
  const measures: IAutoMovieCompiledModel.IMassProperties[] = [];
  const remainder = groups[0]!.parts.length ? piece(0) : null;
  const fragments = model.fractures.map(({ id }, i) => ({
    id,
    model: piece(i + 1),
  }));
  const split = {
    remainder,
    fragments,
    unweighed: record.unweighed,
    ...modelImpact(measures, hit),
  };
  if (!scenes) return { type: "broken", split };
  return {
    type: "broken",
    split,
    scenes: {
      remainder: remainder && scene(remainder, null),
      fragments: fragments.map(({ id, model }) => ({
        id,
        scene: scene(model, id),
      })),
    },
  };

  function scene(
    piece: IAutoMovieCompiledModel,
    id: string | null,
  ): IAutoMovieModel {
    const { mass, centerOfMass } = piece.properties!;
    const { parts, materials, images, affordances } = piece;
    return {
      id: JSON.stringify([model.id, id]),
      name: piece.name,
      origin: "generated",
      parts,
      materials,
      images,
      affordances,
      asset: null,
      body: { mass, centerOfMass },
      ...(record.scene.fits && { fits: record.scene.fits }),
      ...(piece.acoustic && { acoustic: piece.acoustic }),
    };
  }

  function piece(index: number): IAutoMovieCompiledModel {
    const group = groups[index]!;
    let mass: number = 0;
    let first: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const row of group.rows) {
      mass += row.mass;
      first = add(first, scale(row.centerOfMass, row.mass));
    }
    // Sum of fragment masses can overflow to Infinity.
    if (mass <= 0 || mass === Infinity)
      throw new RangeError("A loose piece requires measured mass");
    const centerOfMass: IAutoMovieVector3 = group.rows.length === 1
      ? group.rows[0]!.centerOfMass
      : scale(first, 1 / mass);
    const tensor = preparePhysicalInertiaTensor(group.rows)(
      group.rows,
      centerOfMass,
    );
    // Combined fragment inertia tensor entries can overflow to Infinity.
    if (tensor.some((row) => row.some((entry) => Math.abs(entry) === Infinity)))
      throw new RangeError("Invalid fragment inertia");
    const properties = {
      mass,
      centerOfMass,
      inertia: {
        xx: tensor[0]![0]!,
        yy: tensor[1]![1]!,
        zz: tensor[2]![2]!,
        xy: tensor[0]![1]!,
        xz: tensor[0]![2]!,
        yz: tensor[1]![2]!,
      },
    };
    measures.push(properties);
    const ids: string[] = group.parts.map((part) => part.id);
    // The intact reference area, ground patch and impact measurements
    // describe a different body. No piece inherits them from the split.
    return {
      ...model,
      properties,
      parts: group.parts,
      affordances: group.sites,
      entity: null,
      fractures: [],
      contact: null,
      drag: null,
      restitution: null,
      friction: null,
      kineticFriction: null,
      spans: [],
      stems: {},
      dimensions: { ...model.dimensions, mass },
      masses: Object.fromEntries(
        ids.filter((id) => Object.hasOwn(model.masses, id)).map((id) => [
          id,
          model.masses[id]!,
        ]),
      ),
      surfaces: Object.fromEntries(
        ids.filter((id) => Object.hasOwn(model.surfaces, id)).map((id) => [
          id,
          model.surfaces[id]!,
        ]),
      ),
      frictions: Object.fromEntries(
        ids.filter((id) => Object.hasOwn(model.frictions, id)).map((id) => [
          id,
          model.frictions[id]!,
        ]),
      ),
      yields: Object.fromEntries(
        ids.filter((id) => Object.hasOwn(model.yields, id)).map((id) => [
          id,
          model.yields[id]!,
        ]),
      ),
      cells: new Map(
        ids.filter((id) => model.cells.has(id)).map((id) => [
          id,
          model.cells.get(id)!,
        ]),
      ),
    };
  }
}
