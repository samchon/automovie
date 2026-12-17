import type {
  IAutoMovieModelPhysics,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePhysicalInertiaTensor } from "../../physical-inertia/preparePhysicalInertiaTensor";
import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import { multiply } from "../../rotation/quaternion/multiply";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { UP } from "../../vectors/vector3/UP";
import { dot } from "../../vectors/vector3/dot";
import { scale } from "../../vectors/vector3/scale";
import { subtract } from "../../vectors/vector3/subtract";
import type { IModelBody } from "../IModelBody";
import type { IModelContext } from "../IModelContext";
import type { IModelMember } from "../IModelMember";
import type { IModelWeight } from "../IModelWeight";
import { attemptModel } from "../attemptModel";
import { findModelMember } from "../findModelMember";
import { placeModelAnchor } from "../placeModelAnchor";
import { publishModelIds } from "../publishModelIds";
import type { IModelLoad } from "./IModelLoad";
import { averageModelPoints } from "./averageModelPoints";
import { divideModelMass, type IModelBalance } from "./divideModelMass";
import { readModelLoad } from "./readModelLoad";

/**
 * Divide the declared mass over the placed parts and combine it.
 *
 * Every part is a uniform solid, so its mass divides over its cells by volume.
 * Centres combine by mass and tensors by the parallel-axis theorem, as
 * `mjCBody::InertiaFromGeom` of MuJoCo `da8449a12f`
 * (`src/user/user_objects.cc`) and `MassProperties::from_compound` of Parry
 * `b3c3584ce9` (`src/mass_properties/mass_properties_compound.rs`) combine
 * them. A nested model's bodies keep their masses and add to the total.
 *
 * @returns `null` for a drawn-only model, or when a finding was added.
 */
export function weighModel(context: IModelContext): IModelWeight | null {
  const { physics } = context.declaration;
  if (physics === null) return null;
  const members: IModelMember[] = [...context.members.values()];
  const loads: IModelLoad[] = [];
  for (const member of members)
    attemptModel(
      context,
      "parameter",
      member.id,
      member.element ?? member.line,
      (): void => {
        loads.push(readModelLoad(member, physics.density !== undefined));
      },
    );
  if (loads.length !== members.length) return null;
  let weight: IModelWeight | null = null;
  attemptModel(
    context,
    "parameter",
    "mass",
    physics.mass ?? physics.density ?? null,
    (): void => {
      weight = combine(context, members, loads, physics);
    },
  );
  return weight;
}

function combine(
  context: IModelContext,
  members: readonly IModelMember[],
  loads: readonly IModelLoad[],
  physics: IAutoMovieModelPhysics,
): IModelWeight {
  const nested: IModelBody[] = members.flatMap(moveBodies);
  const kilograms: Map<string, number> = divide(
    context,
    loads,
    nested,
    physics,
  );
  let own: number = physics.mass ?? 0;
  if (physics.mass === undefined)
    for (const mass of kilograms.values()) own += mass;

  const masses: Record<string, number> = {};
  const bodies: IModelBody[] = [];
  for (const [i, member] of members.entries()) {
    const ids: string[] = publishModelIds(member);
    const inner: Readonly<Record<string, number>> | undefined =
      member.form!.nested?.model.masses;
    if (inner !== undefined) {
      for (const [id, mass] of Object.entries(inner))
        masses[`${member.id}/${id}`] = mass;
      continue;
    }
    const { solids, volume }: IModelLoad = loads[i]!;
    for (const [k, id] of ids.entries()) {
      const placed: IModelLoad.ISolid | undefined = solids[k];
      const mass: number =
        placed === undefined
          ? 0
          : kilograms.get(member.id)! * (placed.solid.volume / volume);
      masses[id] = mass;
      if (placed !== undefined && mass > 0)
        bodies.push({
          id,
          mass,
          centerOfMass: placed.centre,
          inertia: scale(placed.solid.unit, mass),
          inertiaRotation: placed.rotation,
        });
    }
  }
  bodies.push(...nested);

  let mass: number = own;
  for (const body of nested) mass += body.mass;
  if (!(mass > 0 && mass < Infinity))
    throw new Error(`the whole model weighs ${mass} kg`);
  const centerOfMass: IAutoMovieVector3 = averageModelPoints(
    bodies.map((body: IModelBody) => [body.centerOfMass, body.mass]),
    mass,
  );
  const tensor: number[][] = preparePhysicalInertiaTensor(bodies)(
    bodies,
    centerOfMass,
  );
  return {
    own,
    masses,
    bodies,
    properties: {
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
    },
  };
}

/**
 * Kilograms of each declared part and line.
 *
 * An absolute density weighs each by its volume, as `Shape.compute_mass` of
 * build123d `fce780c8c0` (`src/build123d/topology/shape_core.py`) does.
 */
function divide(
  context: IModelContext,
  loads: readonly IModelLoad[],
  nested: readonly IModelBody[],
  { mass, density, balance }: IAutoMovieModelPhysics,
): Map<string, number> {
  if ((mass === undefined) === (density === undefined))
    throw new Error("its physics must state either a mass or a density");
  if (density !== undefined) {
    if (!(density > 0 && density < Infinity))
      throw new Error(`its density of ${density} is not positive and finite`);
    if (balance !== undefined)
      throw new Error(
        "an absolute density already fixes every part's mass, so a balance cannot",
      );
    return new Map(
      loads.map((load: IModelLoad): [string, number] => [
        load.id,
        load.mass ?? load.weight * density,
      ]),
    );
  }
  if (!(mass! >= 0 && mass! < Infinity))
    throw new Error(`its mass of ${mass} is negative or not finite`);
  return divideModelMass(
    loads,
    mass!,
    balance === undefined ? null : readBalance(context, nested, balance),
  );
}

function readBalance(
  context: IModelContext,
  nested: readonly IModelBody[],
  { at, against }: IAutoMovieModelPhysics.IBalance,
): IModelBalance {
  const names: Set<string> = new Set();
  for (const name of against) {
    const { member, cell, inner } = findModelMember(context, name);
    if (cell !== null || inner !== null || member.form!.solids.length === 0)
      throw new Error(
        `its balance names "${name}", which is no solid part or line of its own`,
      );
    names.add(name);
  }
  const plane: IAutoMovieRigidTransform = placeModelAnchor(context, at);
  const normal: IAutoMovieVector3 = rotateVector(plane.rotation, UP);
  function distance(point: IAutoMovieVector3): number {
    return dot(subtract(point, plane.position), normal);
  }
  let moment: number = 0;
  for (const body of nested) moment += body.mass * distance(body.centerOfMass);
  return { against: names, distance, moment };
}

/** A nested model's bodies in the enclosing model. */
function moveBodies(member: IModelMember): IModelBody[] {
  const frame: IAutoMovieRigidTransform = member.frame!;
  const place: (local: IAutoMovieVector3) => IAutoMovieVector3 =
    preparePoint(frame);
  return (member.form!.nested?.bodies ?? []).map(
    (body: IModelBody): IModelBody => ({
      ...body,
      id: `${member.id}/${body.id}`,
      centerOfMass: place(body.centerOfMass),
      inertiaRotation: multiply(frame.rotation, body.inertiaRotation),
    }),
  );
}
