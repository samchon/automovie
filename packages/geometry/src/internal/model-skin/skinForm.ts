import type {
  IAutoMovieMesh, IAutoMovieMeshPartSkin, IAutoMovieModelAnchor,
  IAutoMovieModelShapeSkin, IAutoMovieTransform, IAutoMovieVector3,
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
  if (!shape.tubes.length) throw new RangeError("A skin needs at least one tube");
  const positions: number[] = [];
  const indices: number[] = [];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  const palette: Map<string, number> = new Map();
  const skin: IAutoMovieMeshPartSkin = { joints: [], binds: [], boneIndices, weights };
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
      if (!anchor) throw new RangeError("Skin sections require resolved model anchors");
      rows = tube.sections.map((section): ISkinSection => ({
        center: anchor(section.at).translation, ...ovalSection(section),
        ...(section.normal && { normal: section.normal }), influences: section.influences,
      }));
    }
    skinTube(target, tube, rows);
  }
  const mesh: IAutoMovieMesh = meshOf(positions, indices);
  mesh.partSkin = skin;
  return meshForm({ type: "mesh", mesh }, false);

  function reserve(vertices: number, corners: number): void {
    if (weights.length + vertices * 4 > 0xffffffff || indices.length + corners > 0xffffffff)
      throw new RangeError("Skin resolution exceeds array capacity");
  }

  function joint(id: string): number {
    const index: number | undefined = palette.get(id);
    if (index !== undefined) return index;
    const { element, forms, frame } = part(id);
    const form = forms[0];
    if (element.id !== id || forms.length !== 1 || !form || element.shape.type === "skin" ||
      (form.geometry.type === "mesh" && (form.geometry.mesh.skin || form.geometry.mesh.partSkin)))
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
    if (!influences.length || influences.length > 4)
      throw new RangeError("A skin vertex needs one to four influences");
    const slots: number[] = [0, 0, 0, 0];
    const values: number[] = [0, 0, 0, 0];
    let total: number = 0;
    for (const [i, influence] of influences.entries()) {
      const weight: number = influence.weight;
      if (weight < 0 || weight > 1) throw new RangeError("Skin weight outside [0,1]");
      const index: number = joint(influence.part);
      const previous: number = slots.indexOf(index);
      if (previous >= 0 && previous < i)
        throw new RangeError(`Duplicate skin influence ${influence.part}`);
      slots[i] = index;
      values[i] = weight;
      total += weight;
    }
    if (Math.abs(total - 1) > values.filter(Boolean).length * SKIN_WEIGHT_STEP) throw new RangeError("Skin weights must sum to one");
    const s0: number = slots[0]!;
    const s1: number = slots[1]!;
    const s2: number = slots[2]!;
    const s3: number = slots[3]!;
    const v0: number = values[0]!;
    const v1: number = values[1]!;
    const v2: number = values[2]!;
    const v3: number = values[3]!;
    return (point: IAutoMovieVector3): number => {
      const index: number = positions.length / 3;
      positions.push(point.x, point.y, point.z);
      boneIndices.push(s0, s1, s2, s3);
      weights.push(v0, v1, v2, v3);
      return index;
    };
  }
}
