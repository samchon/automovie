import type {
  IAutoMovieMeshSkin,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IHumanSkinAppearanceSkin } from "./IHumanSkinAppearanceSkin";
import type { IHumanSkinMask } from "./IHumanSkinMask";

/**
 * Weigh the glabrous skin of the palms, the volar fingers and the soles.
 *
 * It takes the summed skin weight `w` of one hand's or foot's
 * joints. Its rest normal faces palmar or plantar by `c`. The weight is
 * `smoothstep(0, 1, w) smoothstep(-0.35, 0.65, c)`. The two colours therefore
 * meet over about 8 mm on the side of a finger of 8 mm radius, and at the wrist
 * and the ankle over the whole length in which the skin passes from one bone to
 * the next. The palmar direction is
 * `s (index - hand) x (little - index)` from the rest joints. Here `s` is +1
 * on the right and -1 on the left in this right-handed frame, so it holds in
 * any rest hand pose. Plantar is -Y on the standing rest. Thresholds are Own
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
  const leftPalm: [number, number, number] | null = palm(
    skin.restBones,
    "left",
    -1,
  );
  const rightPalm: [number, number, number] | null = palm(
    skin.restBones,
    "right",
    1,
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
    const length: number = Math.hypot(nx, ny, nz);
    if (length <= 0) continue;
    let facing: number;
    if (group >= 3) facing = -ny / length;
    else {
      const axis: [number, number, number] | null = group === 1
        ? leftPalm
        : rightPalm;
      if (axis === null) continue;
      facing = (nx * axis[0] + ny * axis[1] + nz * axis[2]) / length;
    }
    const weight: number = smoothstep(0, 1, bestSum) *
      smoothstep(-0.35, 0.65, facing);
    if (weight > 0) {
      vertices.push(v);
      weights.push(weight);
    }
  }
  return { vertices: Uint32Array.from(vertices), weights: Float32Array.from(weights) };
}

/** Unit palmar direction of one rest hand, or null without its joints. */
function palm(
  bones: readonly IAutoMovieResolvedBone[],
  side: "left" | "right",
  sign: number,
): [number, number, number] | null {
  function at(name: string): [number, number, number] | null {
    const bone: IAutoMovieResolvedBone | undefined = bones.find(
      (entry: IAutoMovieResolvedBone): boolean => entry.bone === name,
    );
    return bone === undefined
      ? null
      : [bone.worldPosition.x, bone.worldPosition.y, bone.worldPosition.z];
  }
  const hand: [number, number, number] | null = at(side + "Hand");
  const index: [number, number, number] | null = at(side + "IndexProximal");
  const little: [number, number, number] | null = at(side + "LittleProximal");
  if (hand === null || index === null || little === null) return null;
  const a: number[] = [
    index[0] - hand[0],
    index[1] - hand[1],
    index[2] - hand[2],
  ];
  const b: number[] = [
    little[0] - index[0],
    little[1] - index[1],
    little[2] - index[2],
  ];
  const n: [number, number, number] = [
    sign * (a[1]! * b[2]! - a[2]! * b[1]!),
    sign * (a[2]! * b[0]! - a[0]! * b[2]!),
    sign * (a[0]! * b[1]! - a[1]! * b[0]!),
  ];
  const length: number = Math.hypot(n[0], n[1], n[2]);
  return length > 0 ? [n[0] / length, n[1] / length, n[2] / length] : null;
}

/** Hermite smoothstep from `a` to `b`. */
function smoothstep(a: number, b: number, x: number): number {
  const t: number = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
