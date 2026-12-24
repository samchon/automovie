import type {
  IAutoMovieMesh,
  IAutoMovieMeshPartSkin,
  IAutoMovieModelAnchor,
  IAutoMovieModelShapeSkin,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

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
  const skin: IAutoMovieMeshPartSkin = {
    joints: [],
    binds: [],
    boneIndices,
    weights,
  };
  const target: ISkinSurface = { indices, reserve, bind };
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
  mesh.partSkin = skin;
  return meshForm({ type: "mesh", mesh }, false);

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
    const { element, forms, frame } = part(id);
    const form = forms[0];
    if (element.id !== id || forms.length !== 1 || !form || element.shape.type === "skin" ||
      (form.geometry.type === "mesh" &&
        (form.geometry.mesh.skin ||
        form.geometry.mesh.partSkin)))
      throw new RangeError(`Skin joint ${id} must name a single rigid part`);
    const next: number = skin.joints.length;
    palette.set(id, next);
    skin.joints.push(id);
    skin.binds.push(compose(frame, form.frame));
    return next;
  }

  function bind(
    influences: readonly IAutoMovieModelShapeSkin.IInfluence[],
  ): (point: IAutoMovieVector3) => number {
    if (!influences.length)
      throw new RangeError("A skin vertex needs an influence");
    const slots: number[] = [];
    const values: number[] = [];
    let total: number = 0;
    for (const influence of influences) {
      const weight: number = influence.weight;
      if (weight < 0 || weight > 1)
        throw new RangeError("Skin weight outside [0,1]");
      const index: number = joint(influence.part);
      if (slots.includes(index))
        throw new RangeError(`Duplicate skin influence ${influence.part}`);
      slots.push(index);
      values.push(weight);
      total += weight;
    }
    if (Math.abs(total - 1) > values.filter(Boolean).length * SKIN_WEIGHT_STEP)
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
}
