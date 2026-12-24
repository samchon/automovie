import type {
  IAutoMovieCompiledModel, IAutoMovieImage, IAutoMovieMaterial,
  IAutoMovieModelFriction, IAutoMovieModelProducts, IAutoMovieModelSubstance, IAutoMovieModelYield,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform";
import { rotateVector } from "../rotation/quaternion";
import type { IModelPiece } from "./IModelPiece";
import type { IModelPlacement } from "./IModelPlacement";
import type { IModelRecord } from "./IModelRecord";
import { invertFrame } from "./invertFrame";
import type { modelJoints } from "./modelJoints";
import { addSubstance } from "./addSubstance";
import { nestedMaterials } from "./nestedMaterials";

// CadQuery 037c089c891b cadquery/assembly.py Assembly.add and _flatten.
// Retain ancestor tuples directly. Render ids are allocated separately from paths.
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
  },
): (rig: ReturnType<typeof modelJoints>, contacts: IAutoMovieModelProducts.IContact[]) => void {
  const parent = element.id;
  const material = nestedMaterials(parent, child, output);
  const ids = new Map<string, string>();
  const names = new Map<string, string>();
  for (const joint of child.joints) names.set(joint.id, allocate(output.names, joint.id));
  for (const { id } of child.model.affordances) if (!names.has(id)) names.set(id, allocate(output.names, id));
  for (const own of Object.values(child.model.substances ?? {})) addSubstance(output.substances, own);
  const at = { position: frame.translation, rotation: frame.rotation };
  const mount = prepareCompose(at);
  const point = preparePoint(at);
  const physical = output.physical && !element.drawn;
  if (physical && child.scene.body && !child.model.properties)
    throw new RangeError(`Missing resolved member inertia for ${parent}`);
  for (const [index, source] of child.model.parts.entries()) {
    const id = allocate(output.used, source.id);
    ids.set(source.id, id);
    const form = forms[index]!;
    const transform = compose(frame, form.frame);
    const part = { ...source, id, transform, material: material(source.material) };
    output.pieces.push({ element, part, form, frame: transform, member: source.id });
    if (physical) {
      if (form.cell) output.cells.set(id, form.cell);
      const shapes = Object.hasOwn(child.solids, source.id) && child.solids[source.id];
      if (shapes) output.solids.set(id, shapes.map((shape, k) => ({
        ...shape, id: shapes.length === 1 ? id : allocate(output.used, JSON.stringify([source.id, k])),
        transform: mount(shape.transform),
      })));
    }
    if (Object.hasOwn(child.model.surfaces, source.id)) output.surfaces.set(id, child.model.surfaces[source.id]!);
    if (Object.hasOwn(child.model.frictions, source.id)) output.frictions.set(id, child.model.frictions[source.id]!);
    const give = Object.hasOwn(child.model.yields, source.id) ? child.model.yields[source.id] : undefined;
    if (give) output.yields.set(id, give.type === "sheet" ? { ...give, held: give.held.map(contactId) } : give);
    output.features.push({ source: { path: [parent], feature: index }, partId: id, frame: transform,
      cells: output.cells.has(id) ? [index] : [] });
  }
  for (const feature of child.features) output.features.push({
    partId: partId(feature.partId), source: { ...feature.source, path: [parent, ...feature.source.path] },
    frame: compose(frame, feature.frame), cells: physical ? feature.cells : [],
  });
  return (rig, contacts): void => {
    const owner = rig.owners.get(parent);
    const local = owner && invertFrame(rig.frames.get(owner)!);
    if (owner) {
      const slot = rig.joints.findIndex((joint) => joint.id === owner);
      const joint = rig.joints[slot]!;
      const moving = new Set(child.joints.flatMap((row) => row.parts.map(partId)));
      const parts = joint.parts.filter((id) => !moving.has(id));
      rig.joints[slot] = { ...joint, parts };
      const site = rig.affordances.find((a) => a.id === owner);
      if (site) site.parts = parts;
    }
    for (const joint of child.joints) {
      const id = contactId(joint.id);
      if (child.drives && Object.hasOwn(child.drives, joint.id)) rig.drives.set(id, child.drives[joint.id]!);
      const base = joint.parent === null ? owner ?? null : contactId(joint.parent);
      const world = compose(joint.parent === null ? frame : rig.frames.get(base!)!, joint.rest);
      rig.frames.set(id, world);
      const parts = joint.parts.map(partId);
      rig.joints.push({ ...joint, id, parent: base, parts, rest: joint.parent !== null
        ? joint.rest : local ? compose(local, world) : world });
      for (const part of parts) rig.owners.set(part, id);
    }
    for (const site of child.model.affordances) {
      const rides = site.rides ? contactId(site.rides) : owner;
      rig.affordances.push({ ...site, id: contactId(site.id), frame: compose(frame, site.frame),
        ...(rides && { rides }), ...(site.parts && { parts: site.parts.map(partId) }),
        ...(site.materialPart && { materialPart: partId(site.materialPart) }),
        ...(site.gate && { gate: contactId(site.gate) }),
        ...(site.follows && { follows: { ...site.follows, id: contactId(site.follows.id) } }),
        ...(site.footrests && { footrests: sides(site.footrests) }),
        ...(site.handholds && { handholds: sides(site.handholds) }) });
    }
    for (const contact of child.contacts) contacts.push({ id: contactId(contact.id), part: partId(contact.part),
      point: point(contact.point), normal: rotateVector(frame.rotation, contact.normal) });
  };

  function allocate(used: Set<string>, name: string): string {
    let id = JSON.stringify([parent, name]);
    while (used.has(id)) id = "#" + id;
    used.add(id);
    return id;
  }

  function contactId(name: string): string {
    const id = names.get(name);
    if (!id) throw new RangeError(`Missing assembly contact ${name}`);
    return id;
  }

  function sides(input: Partial<Record<"left" | "right", string>>): Partial<Record<"left" | "right", string>> {
    return { ...(input.left && { left: contactId(input.left) }), ...(input.right && { right: contactId(input.right) }) };
  }

  function partId(name: string): string {
    const id = ids.get(name);
    if (id) return id;
    const first = child.features.find((row) => row.source.path[0] === name);
    if (!first) throw new RangeError(`Missing assembly member ${name}`);
    return ids.get(first.partId)!;
  }
}
