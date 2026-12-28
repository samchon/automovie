import type {
  IAutoMovieCompiledModel,
  IAutoMovieImage,
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMovieModelFit,
  IAutoMovieModelFriction,
  IAutoMovieModelOutput,
  IAutoMovieModelProducts,
  IAutoMovieModelSubstance,
  IAutoMovieModelYield,
  IAutoMoviePhysicalShape,
  IAutoMovieTransform,
} from "@automovie/interface";

import { renameLaw } from "../articulated-rig/renameLaw";
import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose, of } from "../rigid-transforms/transform";
import { rotateVector } from "../rotation/quaternion";
import type { IModelPiece } from "./IModelPiece";
import type { IModelPlacement } from "./IModelPlacement";
import type { IModelRecord } from "./IModelRecord";
import type { INestedRig } from "./INestedRig";
import type { ModelIssues } from "./ModelIssues";
import { addSubstance } from "./addSubstance";
import { invertFrame } from "./invertFrame";
import type { modelJoints } from "./modelJoints";
import { nestedMaterials } from "./nestedMaterials";

/**
 * Lay a nested model into the one that carries it. Its parts keep the path of their ancestors,
 * and their ids are given apart from it.
 *
 * @reference [CadQuery](https://github.com/CadQuery/cadquery): a flattened assembly
 */
export function placeAssembly(
  { element, frame, forms }: IModelPlacement, child: IModelRecord,
  output: {
    materialIds: Set<string>; imageIds: Set<string>;
    used: Set<string>; names: Set<string>; images: IAutoMovieImage[]; materials: IAutoMovieMaterial[];
    pieces: IModelPiece[]; features: IAutoMovieModelProducts.IFeature[];
    cells: Map<string, IAutoMovieCompiledModel.ICell>; solids: Map<string, IAutoMoviePhysicalShape[]>;
    surfaces: Map<string, string>; substances: Map<string, IAutoMovieModelSubstance>;
    frictions: Map<string, readonly IAutoMovieModelFriction[]>;
    yields: Map<string, IAutoMovieModelYield>; physical: boolean;
    lightIds: Set<string>; lights: IAutoMovieModel.ILight[]; outputs: IAutoMovieModelOutput[];
    fits: IAutoMovieModelFit[];
  },
  issues: ModelIssues, path: readonly (string | number)[],
): (
  rig: ReturnType<typeof modelJoints>,
  contacts: IAutoMovieModelProducts.IContact[],
) => INestedRig | null {
  const parent = element.id;
  const material = nestedMaterials(parent, child, output);
  const ids = new Map<string, string>();
  const names = new Map<string, string>();
  for (const joint of child.joints)
    names.set(joint.id, allocate(output.names, joint.id));
  for (const { id } of child.model.affordances)
    if (!names.has(id)) names.set(id, allocate(output.names, id));
  for (const own of Object.values(child.model.substances ?? {}))
    issues.attempt("model.material", path, () => { addSubstance(output.substances, own); });
  const at = { position: frame.translation, rotation: frame.rotation };
  const mount = prepareCompose(at);
  const point = preparePoint(at);
  let featurePartByRoot: Map<string, string> | undefined;
  const physical = output.physical && !element.drawn;
  /** What gives way, by its new name. It may name parts that come after it. */
  const limp: Map<string, IAutoMovieModelYield> = new Map();
  if (physical && child.scene.body && !child.model.properties)
    issues.tell("model.mass", "reference", path, `Missing resolved member inertia for ${parent}`, parent);
  for (const [index, source] of child.model.parts.entries()) {
    const id = allocate(output.used, source.id);
    ids.set(source.id, id);
    const form = forms[index]!;
    const transform = compose(frame, form.frame);
    const part = {
      ...source,
      id,
      transform,
      material: material(source.material),
    };
    output.pieces.push({
      element,
      part,
      form,
      frame: transform,
      member: source.id,
    });
    if (physical) {
      if (form.cell) output.cells.set(id, form.cell);
      const shapes = Object.hasOwn(child.solids, source.id) &&
        child.solids[source.id];
      if (shapes) output.solids.set(id, shapes.map((shape, k) => ({
        ...shape, id: shapes.length === 1 ? id : allocate(output.used, JSON.stringify([source.id, k])),
        transform: mount(shape.transform),
      })));
    }
    if (Object.hasOwn(child.model.surfaces, source.id))
      output.surfaces.set(id, child.model.surfaces[source.id]!);
    if (Object.hasOwn(child.model.frictions, source.id))
      output.frictions.set(id, child.model.frictions[source.id]!);
    const give = Object.hasOwn(child.model.yields, source.id)
      ? child.model.yields[source.id]
      : undefined;
    if (give) limp.set(id, give);
    output.features.push({
      source: { path: [parent], feature: index },
      partId: id,
      frame: transform,
      cells: output.cells.has(id) ? [index] : [],
    });
  }
  for (const [id, give] of limp)
    output.yields.set(id, give.type === "squeeze" ? give : {
      ...give,
      held: give.held.flatMap((name) => contactId(name) ?? []),
      ...(give.carries && { carries: give.carries.flatMap(partId) }),
    });
  for (const feature of child.features) for (const id of partId(feature.partId)) output.features.push({
    partId: id, source: { ...feature.source, path: [parent, ...feature.source.path] },
    frame: compose(frame, feature.frame), cells: physical ? feature.cells : [],
  });
  for (const fit of child.scene.fits ?? [])
    output.fits.push({ ...fit, parts: fit.parts.flatMap(partId) });
  // Names that only the rig has. A loose part may have that of the part it is drawn as.
  const members: Map<string, string> = new Map([...ids, ...names]);
  const stated = child.statedRig;
  for (const { id } of stated
    ? [stated.couplings, stated.shares, stated.channels, stated.symmetries, stated.habits,
      stated.loose, stated.relations, stated.sites, stated.ends].flatMap((
        list,
      ): readonly { readonly id: string }[] => list ?? [])
    : [])
    if (!members.has(id)) members.set(id, allocate(output.names, id));
  const base = child.model.entity?.root;
  const root: string = base?.id ?? "root";
  const stands: IAutoMovieTransform = base
    ? compose(frame, of(base.frame.position, base.frame.rotation))
    : frame;
  const lamps: Map<string, string> = new Map(
    (child.scene.lights ?? []).map(({ light }) => [
      light.id,
      allocate(output.lightIds, light.id),
    ]),
  );
  for (const { channel, to, ...value } of child.scene.outputs ?? [])
    issues.attempt("model.output", path, () => {
      const add = (to: IAutoMovieModelOutput["to"]): number =>
        output.outputs.push({ ...value, channel: members.get(channel) ?? channel, to });
      if (to.type === "material")
        add({ ...to, material: material(to.material)! });
      else if (to.type === "light")
        add({ ...to, light: lamps.get(to.light) ?? to.light });
      else if ("part" in to)
        for (const part of partId(to.part)) add({ ...to, part });
      else add(to);
    });
  return (rig, contacts): INestedRig | null => {
    const owner = rig.owners.get(parent);
    const local = owner && invertFrame(rig.frames.get(owner)!);
    if (owner) {
      const slot = rig.joints.findIndex((joint) => joint.id === owner);
      const joint = rig.joints[slot]!;
      const moving = new Set(
        child.joints.flatMap((row) => row.parts.flatMap(partId)),
      );
      const parts = joint.parts.filter((id) => !moving.has(id));
      rig.joints[slot] = { ...joint, parts };
      const site = rig.affordances.find((a) => a.id === owner);
      if (site?.kind !== undefined) site.parts = parts;
    }
    for (const joint of child.joints) {
      const id = names.get(joint.id)!;
      if (child.drives && Object.hasOwn(child.drives, joint.id))
        rig.drives.set(id, child.drives[joint.id]!);
      const base = joint.parent === null
        ? (owner ?? null)
        : names.get(joint.parent)!;
      const world = compose(
        joint.parent === null ? frame : rig.frames.get(base!)!,
        joint.rest,
      );
      rig.frames.set(id, world);
      const parts = joint.parts.flatMap(partId);
      rig.joints.push({
        ...joint,
        id,
        parent: base,
        parts,
        rest: joint.parent !== null
          ? joint.rest
          : local
            ? compose(local, world)
            : world,
      });
      for (const part of parts) rig.owners.set(part, id);
    }
    for (const site of child.model.affordances) {
      const { rides: riding, gate: gated, materialPart: matter, ...own } = site;
      const rides = riding ? (contactId(riding) ?? owner) : owner;
      const gate = gated ? contactId(gated) : undefined;
      const materialPart = matter ? partId(matter)[0] : undefined;
      const placed = {
        id: names.get(site.id)!,
        frame: compose(frame, site.frame),
        ...(rides && { rides }),
        ...(materialPart && { materialPart }),
        ...(gate && { gate }),
      };
      if (own.kind === undefined) rig.affordances.push({ ...own, ...placed });
      else {
        const { parts: driven, ...joint } = own;
        rig.affordances.push({
          ...joint,
          ...placed,
          ...(driven && { parts: driven.flatMap(partId) }),
        });
      }
    }
    for (const law of child.laws ?? []) {
      const own = renameLaw(law, contactId);
      if (own) rig.laws.push(own);
    }
    for (const contact of child.contacts) {
      const id = contactId(contact.id);
      if (id) for (const part of partId(contact.part)) contacts.push({ id, part,
        point: point(contact.point), normal: rotateVector(frame.rotation, contact.normal) });
    }
    for (const { link, light } of child.scene.lights ?? []) {
      const id: string = lamps.get(light.id)!;
      const joint: string | undefined = link === null || link === root
        ? undefined
        : contactId(link);
      const at: IAutoMovieTransform = link === root ? stands : frame;
      output.lights.push(
        joint === undefined
          ? {
              link: owner ?? null,
              light: {
                ...light,
                id,
                transform: compose(
                  local ? compose(local, at) : at,
                  light.transform,
                ),
              },
            }
          : { link: joint, light: { ...light, id } },
      );
    }
    return stated
      ? {
          stated,
          rename: (id, space) =>
            (space === "part" ? ids.get(id) : undefined) ??
            members.get(id) ??
            id,
          root,
          frame: stands,
          owner,
        }
      : null;
  };

  function allocate(used: Set<string>, name: string): string {
    let id = JSON.stringify([parent, name]);
    while (used.has(id)) id = "#" + id;
    used.add(id);
    return id;
  }

  /** The new name of a contact of the child, told where the child has none. */
  function contactId(name: string): string | undefined {
    const id = names.get(name);
    if (!id)
      issues.tell("model.assembly", "reference", path, `Missing assembly contact ${name}`, name);
    return id;
  }

  /** The new name of a member of the child, or none, which is told. */
  function partId(name: string): [string] | [] {
    let id: string | undefined = ids.get(name);
    if (!id) {
      if (!featurePartByRoot) {
        featurePartByRoot = new Map();
        for (const row of child.features) {
          const rootName: string | undefined = row.source.path[0];
          if (rootName !== undefined && !featurePartByRoot.has(rootName))
            featurePartByRoot.set(rootName, row.partId);
        }
      }
      const mapped: string | undefined = featurePartByRoot.get(name);
      if (mapped !== undefined) id = ids.get(mapped);
    }
    if (id) return [id];
    issues.tell(
      "model.assembly",
      "reference",
      path,
      `Missing assembly member ${name}`,
      name,
    );
    return [];
  }
}
