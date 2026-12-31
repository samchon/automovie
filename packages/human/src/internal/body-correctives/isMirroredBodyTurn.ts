import type {
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshSkin,
  IAutoMovieVector3,
} from "@automovie/interface";

import { MIRROR_TOLERANCE } from "./MIRROR_TOLERANCE";
import { isMirroredSkinWeights } from "./isMirroredSkinWeights";
import { isSagittalMirrorVec } from "./isSagittalMirrorVec";

/**
 * A turn is an axial vector. For sagittal reflection S the matching turn is
 * -S times the original, with the sign of the sampled angle accounted for.
 * The sampled vertices must also correspond in both directions. The normals
 * of their neighbours matter because a target includes the changed fan.
 */
export function isMirroredBodyTurn(
  prior: {
    readonly worldAxis: IAutoMovieVector3 | undefined;
    readonly vertices: Int32Array;
    readonly targets: readonly IAutoMovieMeshMorphTarget[];
  },
  worldAxis: IAutoMovieVector3 | undefined,
  sign: number,
  vertices: ArrayLike<number>,
  skin: IAutoMovieMeshSkin,
  positions: ArrayLike<number>,
  normals: ArrayLike<number>,
  partners: Int32Array,
): boolean {
  if (!prior.worldAxis || !worldAxis || vertices.length !== prior.vertices.length ||
    !isSagittalMirrorVec(prior.worldAxis, {
      x: -sign * worldAxis.x,
      y: -sign * worldAxis.y,
      z: -sign * worldAxis.z,
    })) return false;
  const support = new Set(prior.vertices);
  for (let i = 0; i < vertices.length; ++i) {
    const v: number = vertices[i]!;
    const p: number = partners[v]!;
    if (p < 0 || !support.delete(p) || !mirroredVertex(v)) return false;
  }
  for (const target of prior.targets) {
    const rows = target.indices!;
    for (let i = 0; i < rows.length; ++i)
      if (!mirroredVertex(rows[i]!)) return false;
  }
  return isMirroredSkinWeights(skin, partners, prior.vertices);

  function mirroredVertex(v: number): boolean {
    const p: number = partners[v]!;
    if (p < 0 || partners[p] !== v) return false;
    const i: number = 3 * v;
    const j: number = 3 * p;
    return positions[i] === positions[j] &&
      positions[i + 1] === positions[j + 1] &&
      positions[i + 2] === -positions[j + 2]! &&
      Math.abs(normals[i]! - normals[j]!) <= MIRROR_TOLERANCE &&
      Math.abs(normals[i + 1]! - normals[j + 1]!) <= MIRROR_TOLERANCE &&
      Math.abs(normals[i + 2]! + normals[j + 2]!) <= MIRROR_TOLERANCE;
  }
}
