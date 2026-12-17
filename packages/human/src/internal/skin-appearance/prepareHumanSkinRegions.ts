import type {
  IAutoMovieMeshSkin,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { HUMAN_MOUTH_LINING_OWNERS } from "../skin-rig/HUMAN_MOUTH_LINING_OWNERS";
import type { IPreparedMeshBuffers } from "../skin-rig/archive/IPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import { readHumanMouthRimSides } from "../skin-rig/readHumanMouthRimSides";
import type { IHumanSkinAppearanceSkin } from "./IHumanSkinAppearanceSkin";
import type { IHumanSkinMask } from "./IHumanSkinMask";
import type { IHumanSkinRegions } from "./IHumanSkinRegions";

/**
 * Locate the oral lining, the vermilion and the glabrous skin once on one
 * immutable rest generation.
 *
 * The lining is read from its surface owners.
 *
 * The vermilion grows outward from the mouth port's rim on each lip. A vertex
 * takes the nearer rim polyline and its Euclidean distance `d` to it. The
 * admitted stomion-to-labiale height `H` of that lip tapers to the corners as
 * `H sqrt(1 - s^2)`, where `s` is the closest rim point's lateral share of
 * the half width. Weight is `1 - smoothstep(h - EDGE, h + EDGE, d)`. The
 * straight distance stands in for the surface distance on the curved lip,
 * and the taper replaces the actual Cupid's bow.
 *
 * Glabrous skin takes the summed skin weight `w` of one hand's or foot's
 * joints. Its rest normal faces palmar or plantar by `c`. The weight is
 * `smoothstep(0.3, 0.8, w) smoothstep(0, 0.35, c)`. The palmar direction is
 * `s (index - hand) x (little - index)` from the rest joints. Here `s` is +1
 * on the right and -1 on the left in this right-handed frame, so it holds in
 * any rest hand pose. Plantar is -Y on the standing rest. Thresholds are Own
 * conventions. A curled finger's volar pad can face away from the palm and be
 * missed.
 *
 * Absent rims, skin weights, normals or hand joints leave that region empty.
 */
export function prepareHumanSkinRegions(
  skin: IHumanSkinAppearanceSkin,
): IHumanSkinRegions {
  const buffers: IPreparedMeshBuffers | undefined = readPreparedMeshBuffers(
    skin.bodyMesh,
  );
  const positions: ArrayLike<number> = buffers?.positions ??
    skin.bodyMesh.positions;
  const indices: ArrayLike<number> | null = buffers?.indices ??
    skin.bodyMesh.indices;
  const normals: ArrayLike<number> | null = buffers?.normals ??
    skin.bodyMesh.normals;
  if (!indices || indices.length % 3 !== 0 || positions.length % 3 !== 0 ||
      skin.coordinates.length !== positions.length)
    throw new Error("Skin appearance needs an indexed skin with aligned charts.");
  const count: number = positions.length / 3;
  const inLining: Uint8Array = Uint8Array.from(
    skin.owners,
    (name: string): number => Number(HUMAN_MOUTH_LINING_OWNERS.has(name)),
  );
  const lining: number[] = [];
  for (let v: number = 0; v < count; ++v)
    if (inLining[skin.coordinates[3 * v]!] === 1) lining.push(v);
  return {
    lining: Uint32Array.from(lining),
    lip: vermilion(skin, positions, indices, inLining),
    palm: glabrous(skin, positions, normals, count),
  };
}

/** Own: half-width of the vermilion border's blend, metres. */
const EDGE: number = 0.0003;

/** Hermite smoothstep from `a` to `b`. */
function smoothstep(a: number, b: number, x: number): number {
  const t: number = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function mask(vertices: number[], weights: number[]): IHumanSkinMask {
  return {
    vertices: Uint32Array.from(vertices),
    weights: Float32Array.from(weights),
  };
}

function vermilion(
  skin: IHumanSkinAppearanceSkin,
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  inLining: Uint8Array,
): IHumanSkinMask {
  const sides: Int8Array = readHumanMouthRimSides(
    Array.isArray(indices)
      ? (indices as readonly number[])
      : Array.from(indices),
    skin.coordinates,
    skin.owners,
  );
  const upper: number[] = [];
  const lower: number[] = [];
  for (let v: number = 0; v < sides.length; ++v)
    if (sides[v] !== 0) (sides[v] === 1 ? upper : lower).push(v);
  if (upper.length === 0 || lower.length === 0) return mask([], []);
  function z(v: number): number {
    return positions[3 * v + 2]!;
  }
  for (const edge of [upper, lower])
    edge.sort((a: number, b: number): number => z(a) - z(b));
  // Both lips close at the shared corners.
  for (const [from, to] of [
    [upper, lower],
    [lower, upper],
  ] as const) {
    if (z(from[0]!) < z(to[0]!)) to.unshift(from[0]!);
    if (z(from.at(-1)!) > z(to.at(-1)!)) to.push(from.at(-1)!);
  }
  const left: number = z(upper[0]!);
  const right: number = z(upper.at(-1)!);
  const centre: number = (left + right) / 2;
  const half: number = (right - left) / 2;
  if (!(half > 0)) return mask([], []);
  const heights: [number, number] = [
    skin.mouth.upper / 1000,
    skin.mouth.lower / 1000,
  ];
  const reach: number = Math.max(heights[0], heights[1]) + EDGE;
  const low: [number, number, number] = [Infinity, Infinity, Infinity];
  const high: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (const v of [...upper, ...lower])
    for (let k: number = 0; k < 3; ++k) {
      low[k] = Math.min(low[k]!, positions[3 * v + k]! - reach);
      high[k] = Math.max(high[k]!, positions[3 * v + k]! + reach);
    }
  const point: [number, number, number] = [0, 0, 0];
  // Distance to a rim polyline and the lateral place of the closest point.
  function nearest(rim: number[]): [number, number] {
    let best: number = Infinity;
    let place: number = 0;
    for (let i: number = 0; i < rim.length; ++i) {
      const a: number = 3 * rim[i]!;
      const b: number = 3 * rim[Math.min(i + 1, rim.length - 1)]!;
      let along: number = 0;
      let span: number = 0;
      for (let k: number = 0; k < 3; ++k) {
        const d: number = positions[b + k]! - positions[a + k]!;
        along += (point[k]! - positions[a + k]!) * d;
        span += d * d;
      }
      const t: number = span > 0 ? Math.max(0, Math.min(1, along / span)) : 0;
      let distance: number = 0;
      for (let k: number = 0; k < 3; ++k) {
        const q: number = positions[a +
          k]! +
          t * (positions[b +
          k]! -
          positions[a +
          k]!);
        distance += (point[k]! - q) ** 2;
      }
      if (distance < best) {
        best = distance;
        place = positions[a + 2]! + t * (positions[b + 2]! - positions[a + 2]!);
      }
    }
    return [Math.sqrt(best), place];
  }
  const vertices: number[] = [];
  const weights: number[] = [];
  for (let v: number = 0; v < sides.length; ++v) {
    if (inLining[skin.coordinates[3 * v]!] === 1) continue;
    let inside: boolean = true;
    for (let k: number = 0; k < 3; ++k) {
      point[k] = positions[3 * v + k]!;
      inside &&= point[k]! >= low[k]! && point[k]! <= high[k]!;
    }
    if (!inside) continue;
    const top: [number, number] = nearest(upper);
    const bottom: [number, number] = nearest(lower);
    const [distance, place]: [number, number] = top[0] <= bottom[0]
      ? top
      : bottom;
    const share: number = (place - centre) / half;
    const height: number = heights[top[0] <= bottom[0] ? 0 : 1] *
      Math.sqrt(Math.max(0, 1 - share * share));
    const weight: number = 1 -
      smoothstep(height - EDGE, height + EDGE, distance);
    if (weight > 0) {
      vertices.push(v);
      weights.push(weight);
    }
  }
  return mask(vertices, weights);
}

function glabrous(
  skin: IHumanSkinAppearanceSkin,
  positions: ArrayLike<number>,
  normals: ArrayLike<number> | null,
  count: number,
): IHumanSkinMask {
  const binding: IAutoMovieMeshSkin | null | undefined = skin.bodyMesh.skin;
  if (!binding || !normals || normals.length !== positions.length)
    return mask([], []);
  // Group 0 is neither; 1 and 2 are the left and right hand; 3 and 4 the feet.
  const groups: Int8Array = Int8Array.from(
    binding.joints,
    (joint: string): number => {
      const hand: RegExpExecArray | null = /^(left|right)(Hand|Thumb|Index|Middle|Ring|Little)/u.exec(
        joint,
      );
      if (hand !== null) return hand[1] === "left" ? 1 : 2;
      const foot: RegExpExecArray | null = /^(left|right)(Foot|Toes)/u.exec(
        joint,
      );
      if (foot !== null) return foot[1] === "left" ? 3 : 4;
      return 0;
    },
  );
  const palmar: ([number, number, number] | null)[] = [
    palm(skin.restBones, "left", -1),
    palm(skin.restBones, "right", 1),
  ];
  const stride: number = binding.influences ?? 4;
  const sums: Float64Array = new Float64Array(5);
  const vertices: number[] = [];
  const weights: number[] = [];
  for (let v: number = 0; v < count; ++v) {
    sums.fill(0);
    for (let s: number = 0; s < stride; ++s) {
      const g: number = groups[binding.boneIndices[stride * v + s]!]!;
      sums[g] = sums[g]! + binding.weights[stride * v + s]!;
    }
    let group: number = 0;
    for (let g: number = 1; g < 5; ++g) if (sums[g]! > sums[group]!) group = g;
    if (group === 0) continue;
    const length: number = Math.hypot(
      normals[3 * v]!,
      normals[3 * v + 1]!,
      normals[3 * v + 2]!,
    );
    if (!(length > 0)) continue;
    let facing: number;
    if (group >= 3) facing = -normals[3 * v + 1]! / length;
    else {
      const axis: [number, number, number] | null = palmar[group - 1]!;
      if (axis === null) continue;
      facing = (normals[3 * v]! * axis[0] + normals[3 * v + 1]! * axis[1] +
        normals[3 * v + 2]! * axis[2]) / length;
    }
    const weight: number = smoothstep(0.3, 0.8, sums[group]!) *
      smoothstep(0, 0.35, facing);
    if (weight > 0) {
      vertices.push(v);
      weights.push(weight);
    }
  }
  return mask(vertices, weights);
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
