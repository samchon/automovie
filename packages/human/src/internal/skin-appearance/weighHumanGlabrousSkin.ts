import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";
import type {
  IAutoMovieMeshSkin,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanSkinAppearanceSkin } from "./IHumanSkinAppearanceSkin";
import type { IHumanSkinMask } from "./IHumanSkinMask";
import { aimHumanPalm } from "./aimHumanPalm";

/**
 * Weigh the glabrous skin of the palms, the volar fingers and the soles.
 *
 * It takes the summed skin weight `w` of one hand's or foot's
 * joints. Its rest normal faces palmar or plantar by `c`. The weight is
 * `smoothstep(0, 1, w) smoothstep(-0.35, 0.65, c)`. The two colours therefore
 * meet over about 8 mm on the side of a finger of 8 mm radius, and at the wrist
 * and the ankle over the whole length in which the skin passes from one bone to
 * the next. The palmar direction is that of `aimHumanPalm`. Plantar is -Y on the standing rest. Thresholds are Own
 * conventions. A curled finger's volar pad can face away from the palm and be
 * missed.
 *
 * Absent skin weights, normals or hand joints leave it empty.
 */
export function weighHumanGlabrousSkin(
  skin: IHumanSkinAppearanceSkin,
  positions: ArrayLike<number>,
  normals: ArrayLike<number> | null,
  count: number,
): IHumanSkinMask {
  const binding: IAutoMovieMeshSkin | null | undefined = skin.bodyMesh.skin;
  if (!binding || !normals || normals.length !== positions.length)
    return { vertices: new Uint32Array(0), weights: new Float32Array(0) };
  // Group 0 is neither; 1 and 2 are the left and right hand; 3 and 4 the feet.
  const groups: Int8Array = Int8Array.from(
    binding.joints,
    (joint: string): number => {
      const hand: RegExpExecArray | null = /^(left|right)(Hand|Thumb|Index|Middle|Ring|Little)/u.exec(
        joint,
      );
      if (hand !== null) return hand[1] === "left" ? 1 : 2;
      const foot: RegExpExecArray | null = /^(left|right)(Foot|Subtalar|Midfoot|Hallux|Toe)/u.exec(
        joint,
      );
      if (foot !== null) return foot[1] === "left" ? 3 : 4;
      return 0;
    },
  );
  const leftPalm: IAutoMovieVector3 | null = aimHumanPalm(
    skin.restBones,
    "left",
  );
  const rightPalm: IAutoMovieVector3 | null = aimHumanPalm(
    skin.restBones,
    "right",
  );
  const stride: number = binding.influences ?? 4;
  const boneIndices: ArrayLike<number> = binding.boneIndices;
  const skinWeights: ArrayLike<number> = binding.weights;
  const vertices: number[] = [];
  const weights: number[] = [];
  for (let v: number = 0; v < count; ++v) {
    let s1: number = 0;
    let s2: number = 0;
    let s3: number = 0;
    let s4: number = 0;
    const base: number = stride * v;
    for (let s: number = 0; s < stride; ++s) {
      const g: number = groups[boneIndices[base + s]!]!;
      const w: number = skinWeights[base + s]!;
      if (g === 0) continue;
      if (g === 1) s1 += w;
      else if (g === 2) s2 += w;
      else if (g === 3) s3 += w;
      else s4 += w;
    }
    let group: number = 0;
    let bestSum: number = 0;
    if (s1 > bestSum) {
      group = 1;
      bestSum = s1;
    }
    if (s2 > bestSum) {
      group = 2;
      bestSum = s2;
    }
    if (s3 > bestSum) {
      group = 3;
      bestSum = s3;
    }
    if (s4 > bestSum) {
      group = 4;
      bestSum = s4;
    }
    if (group === 0) continue;
    const v3: number = 3 * v;
    const nx: number = normals[v3]!;
    const ny: number = normals[v3 + 1]!;
    const nz: number = normals[v3 + 2]!;
    const length: number = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (length <= 0) continue;
    let facing: number;
    if (group >= 3) facing = -ny / length;
    else {
      const axis: IAutoMovieVector3 | null = group === 1 ? leftPalm : rightPalm;
      if (axis === null) continue;
      facing = (nx * axis.x + ny * axis.y + nz * axis.z) / length;
    }
    const weight: number =
      AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, bestSum) *
      AutoMovieGeometryUnitStepOperations.smoothstepBetween(-0.35, 0.65, facing);
    if (weight > 0) {
      vertices.push(v);
      weights.push(weight);
    }
  }
  return {
    vertices: Uint32Array.from(vertices),
    weights: Float32Array.from(weights),
  };
}
