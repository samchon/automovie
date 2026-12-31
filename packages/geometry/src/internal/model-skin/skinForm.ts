import type {
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieModelAnchor,
  IAutoMovieModelShapeSkin,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { matchKeyedStations } from "../keyed-segments/matchKeyedStations";
import { meshOf } from "../mesh-building/meshOf";
import type { IModelForm } from "../model-form/IModelForm";
import { meshForm } from "../model-form/meshForm";
import { ovalSection } from "../model-form/ovalSection";
import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import { compose } from "../rigid-transforms/transform/compose";
import { SKIN_WEIGHT_STEP } from "../shape-validation/SKIN_WEIGHT_STEP";
import type { ISkinSection } from "./ISkinSection";
import type { ISkinSurface } from "./ISkinSurface";
import { chainSections } from "./chainSections";
import { skinCover } from "./skinCover";
import { skinTube } from "./skinTube";

export function skinForm(
  shape: IAutoMovieModelShapeSkin,
  part: (id: string) => IModelPlacement,
  anchor?: (at: IAutoMovieModelAnchor) => IAutoMovieTransform,
): IModelForm {
  if (!shape.tubes.length)
    throw new RangeError("A skin needs at least one tube");
  const positions: number[] = [];
  const indices: number[] = [];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  /** What each vertex follows, and the most that one follows. */
  const held: { slots: readonly number[]; values: readonly number[] }[] = [];
  let width: number = 4;
  const palette: Map<string, number> = new Map();
  const binds: IAutoMovieTransform[] = [];
  const skin: IAutoMovieMeshSkin = {
    joints: [],
    binds,
    boneIndices,
    weights,
  };
  const target: ISkinSurface = { indices, reserve, bind, bindPalette };
  for (const tube of shape.tubes) {
    if (tube.type === "cover") {
      skinCover(target, tube, part);
      continue;
    }
    if (tube.sides !== undefined && (tube.sides < 4 || tube.sides % 4 !== 0))
      throw new RangeError("Use a positive multiple of four sides for a skin section");
    let rows: ISkinSection[];
    if (tube.type === "chain") rows = chainSections(tube, part);
    else {
      if (!anchor)
        throw new RangeError("Skin sections require resolved model anchors");
      const keyedStations = tube.sections
        .filter((section): section is typeof section & { readonly chain: NonNullable<typeof section.chain> } =>
          section.chain !== undefined,
        )
        .map((section) => ({
          ...(section.key !== undefined ? { key: section.key } : {}),
          chain: section.chain,
        }));
      if (keyedStations.length > 0) {
        const matched = matchKeyedStations(keyedStations);
        if (matched.faults.length > 0) {
          throw new RangeError(matched.faults[0]!.message);
        }
      }
      rows = tube.sections.map((section): ISkinSection => ({
        center: anchor(section.at).translation, ...ovalSection(section),
        ...(section.normal && { normal: section.normal }), influences: section.influences,
      }));
    }
    skinTube(target, tube, rows);
  }
  if (held.length * width > 0xffffffff)
    throw new RangeError("Skin resolution exceeds array capacity");
  for (const { slots, values } of held)
    for (let i: number = 0; i < width; ++i) {
      boneIndices.push(slots[i] ?? 0);
      weights.push(values[i] ?? 0);
    }
  if (width > 4) skin.influences = width;
  const mesh: IAutoMovieMesh = meshOf(positions, indices);
  mesh.skin = skin;
  return meshForm({ type: "mesh", mesh });

  function reserve(vertices: number, corners: number): void {
    if (
      positions.length + vertices * 3 > 0xffffffff ||
      indices.length + corners > 0xffffffff
    )
      throw new RangeError("Skin resolution exceeds array capacity");
  }

  function joint(id: string): number {
    const index: number | undefined = palette.get(id);
    if (index !== undefined) return index;
    const { element, forms, frame, nested, bend } = part(id);
    const form = forms[0];
    if (
      element.id !== id ||
      !form ||
      nested !== undefined ||
      bend !== undefined ||
      element.shape.type === "skin" ||
      forms.some(
        (cell) =>
          (cell.geometry.type === "mesh" && cell.geometry.mesh.skin) ||
          !sameRigidFrame(cell.frame, form.frame),
      )
    )
      throw new RangeError(`Skin joint ${id} must name a single rigid part`);
    const next: number = skin.joints.length;
    palette.set(id, next);
    skin.joints.push(forms.length === 1 ? id : JSON.stringify([id, 0]));
    binds.push(compose(frame, form.frame));
    return next;
  }

  function sameRigidFrame(
    a: IAutoMovieTransform,
    b: IAutoMovieTransform,
  ): boolean {
    return (
      a.translation.x === b.translation.x &&
      a.translation.y === b.translation.y &&
      a.translation.z === b.translation.z &&
      a.rotation.x === b.rotation.x &&
      a.rotation.y === b.rotation.y &&
      a.rotation.z === b.rotation.z &&
      a.rotation.w === b.rotation.w &&
      a.scale.x === b.scale.x &&
      a.scale.y === b.scale.y &&
      a.scale.z === b.scale.z
    );
  }

  function bind(
    influences: readonly IAutoMovieModelShapeSkin.IInfluence[],
  ): (point: IAutoMovieVector3) => number {
    if (!influences.length)
      throw new RangeError("A skin vertex needs an influence");
    const slots: number[] = [];
    const values: number[] = [];
    const seen: Set<number> | null = influences.length > 4 ? new Set() : null;
    let total: number = 0;
    let nonzero: number = 0;
    for (const influence of influences) {
      const weight: number = influence.weight;
      if (weight < 0 || weight > 1)
        throw new RangeError("Skin weight outside [0,1]");
      const index: number = joint(influence.part);
      if (seen ? seen.has(index) : slots.includes(index))
        throw new RangeError(`Duplicate skin influence ${influence.part}`);
      seen?.add(index);
      slots.push(index);
      values.push(weight);
      total += weight;
      if (weight !== 0) ++nonzero;
    }
    if (Math.abs(total - 1) > nonzero * SKIN_WEIGHT_STEP)
      throw new RangeError("Skin weights must sum to one");
    width = Math.max(width, slots.length);
    const influence = { slots, values };
    return (point: IAutoMovieVector3): number => {
      const index: number = positions.length / 3;
      positions.push(point.x, point.y, point.z);
      held.push(influence);
      return index;
    };
  }

  function bindPalette(
    parts: readonly string[],
  ): (point: IAutoMovieVector3, rawWeights: readonly number[]) => number {
    if (!parts.length)
      throw new RangeError("A skin vertex needs an influence");
    const slots: number[] = [];
    const seen: Set<number> = new Set();
    for (const id of parts) {
      const index: number = joint(id);
      if (seen.has(index))
        throw new RangeError(`Duplicate skin influence ${id}`);
      seen.add(index);
      slots.push(index);
    }
    width = Math.max(width, slots.length);
    return (
      point: IAutoMovieVector3,
      rawWeights: readonly number[],
    ): number => {
      if (rawWeights.length !== slots.length)
        throw new RangeError("Skin weights must match bone palette");
      let total: number = 0;
      let nonzero: number = 0;
      for (let i: number = 0; i < rawWeights.length; ++i) {
        const weight: number = rawWeights[i]!;
        if (weight < 0 || weight > 1)
          throw new RangeError("Skin weight outside [0,1]");
        total += weight;
        if (weight !== 0) ++nonzero;
      }
      if (Math.abs(total - 1) > nonzero * SKIN_WEIGHT_STEP)
        throw new RangeError("Skin weights must sum to one");
      const index: number = positions.length / 3;
      positions.push(point.x, point.y, point.z);
      held.push({ slots, values: rawWeights });
      return index;
    };
  }
}
