import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeshSkin,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { HUMAN_MOUTH_LINING_OWNERS } from "../skin-rig/HUMAN_MOUTH_LINING_OWNERS";
import { HUMAN_EAR_OWNERS } from "../hair-surface/HUMAN_EAR_OWNERS";
import type { IHumanFaceLandmarks } from "../skin-relief/IHumanFaceLandmarks";
import { locateHumanFaceLandmarks } from "../skin-relief/locateHumanFaceLandmarks";
import type { IPreparedMeshBuffers } from "../skin-rig/archive/IPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import { readHumanMouthRimSides } from "../skin-rig/readHumanMouthRimSides";
import type { IHumanSkinAppearanceSkin } from "./IHumanSkinAppearanceSkin";
import type { IHumanSkinMask } from "./IHumanSkinMask";
import type { IHumanSkinRegions } from "./IHumanSkinRegions";
import { weighHumanFaceTone } from "./weighHumanFaceTone";

/**
 * Locate the oral lining, the vermilion, the glabrous skin, the tones of the
 * face and the nails once on one immutable rest generation.
 *
 * The lining is read from its surface owners.
 *
 * The vermilion ends on the border that the surface names. The weight blends
 * over `EDGE` on both sides of its two lines. A surface that names no border
 * grows the vermilion outward from the mouth port's rim on each lip instead. A
 * vertex takes the nearer rim polyline and its Euclidean distance `d` to it.
 * The admitted stomion-to-labiale height `H` of that lip tapers to the corners
 * as `H sqrt(1 - s^2)`, where `s` is the closest rim point's lateral share of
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
    lip: skin.mouth.vermilion === undefined
      ? vermilion(skin, positions, indices, inLining)
      : borderedVermilion(skin, positions, skin.mouth.vermilion),
    palm: glabrous(skin, positions, normals, count),
    ...complexion(skin, positions, normals, inLining),
    ...nails(skin),
  };
}

/** Flush and shade of the face and the flush of the ears. */
function complexion(
  skin: IHumanSkinAppearanceSkin,
  positions: ArrayLike<number>,
  normals: ArrayLike<number> | null,
  inLining: Uint8Array,
): Pick<IHumanSkinRegions, "flush" | "shade"> {
  const { stomion, width, upper, lower, subnasale, menton }: typeof skin.mouth = skin.mouth;
  const face: IHumanFaceLandmarks | null =
    normals === null || normals.length !== positions.length ||
      stomion === undefined || width === undefined ||
      subnasale === undefined || menton === undefined
      ? null
      : locateHumanFaceLandmarks({
          bodyMesh: skin.bodyMesh,
          restBones: skin.restBones,
          coordinates: skin.coordinates,
          owners: skin.owners,
          mouth: { stomion, width, upper, lower, subnasale, menton },
        });
  if (face === null || normals === null)
    return { flush: mask([], []), shade: mask([], []) };
  const ears: Uint8Array = Uint8Array.from(
    skin.owners,
    (name: string): number => Number(HUMAN_EAR_OWNERS.has(name)),
  );
  const flush: [number[], number[]] = [[], []];
  const shade: [number[], number[]] = [[], []];
  const weights: [number, number] = [0, 0];
  for (let v: number = 0; v < positions.length / 3; ++v) {
    const v3: number = 3 * v;
    const owner: number = skin.coordinates[v3]!;
    if (inLining[owner] === 1) continue;
    if (ears[owner] === 1) {
      flush[0].push(v);
      flush[1].push(EAR);
      continue;
    }
    weighHumanFaceTone(
      face, positions[v3]!, positions[v3 + 1]!, positions[v3 + 2]!, normals[v3]!, weights,
    );
    if (weights[0] !== 0) {
      flush[0].push(v);
      flush[1].push(weights[0]);
    }
    if (weights[1] !== 0) {
      shade[0].push(v);
      shade[1].push(weights[1]);
    }
  }
  return { flush: mask(...flush), shade: mask(...shade) };
}

/** Bed and free edge of every nail, whose stations rise from its root to its edge. */
function nails(
  skin: IHumanSkinAppearanceSkin,
): Pick<IHumanSkinRegions, "edge" | "nail"> {
  const plate: Uint8Array = Uint8Array.from(
    skin.owners,
    (name: string): number => Number(name.endsWith(".nail")),
  );
  const nail: [number[], number[]] = [[], []];
  const edge: [number[], number[]] = [[], []];
  const count: number = skin.coordinates.length / 3;
  const root: Float64Array = new Float64Array(plate.length).fill(Infinity);
  const tip: Float64Array = new Float64Array(plate.length).fill(-Infinity);
  for (let v: number = 0; v < count; ++v) {
    const owner: number = skin.coordinates[3 * v]!;
    const station: number = skin.coordinates[3 * v + 1]!;
    root[owner] = Math.min(root[owner]!, station);
    tip[owner] = Math.max(tip[owner]!, station);
  }
  for (let v: number = 0; v < count; ++v) {
    const owner: number = skin.coordinates[3 * v]!;
    const extent: number = tip[owner]! - root[owner]!;
    if (plate[owner] !== 1 || extent <= 0) continue;
    const free: number = smoothstep(
      FREE - 0.04, FREE + 0.04, (skin.coordinates[3 * v + 1]! - root[owner]!) / extent,
    );
    nail[0].push(v);
    nail[1].push(1 - free);
    edge[0].push(v);
    edge[1].push(free);
  }
  return { nail: mask(...nail), edge: mask(...edge) };
}

/** ESTIMATE: share of the full flush that an ear takes. */
const EAR: number = 0.6;

/** ESTIMATE: share of a nail's stations at which it leaves its bed. */
const FREE: number = 0.9;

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

/**
 * Weigh the skin of the lips between the two lines of its named border. The
 * lines run side by side across the face, so a point's height against each line
 * at its own lateral place tells whether it lies between them.
 */
function borderedVermilion(
  skin: IHumanSkinAppearanceSkin,
  positions: ArrayLike<number>,
  { upper, lower }: NonNullable<IHumanSkinAppearanceSkin["mouth"]["vermilion"]>,
): IHumanSkinMask {
  const inLips: Uint8Array = Uint8Array.from(
    skin.owners,
    (name: string): number => Number(name === "lips"),
  );
  const vertices: number[] = [];
  const weights: number[] = [];
  for (let v: number = 0; v < positions.length / 3; ++v) {
    const v3: number = 3 * v;
    if (inLips[skin.coordinates[v3]!] !== 1) continue;
    const point: AutoMovieVector3Tuple = [
      1000 * positions[v3]!, 1000 * positions[v3 + 1]!, 1000 * positions[v3 + 2]!,
    ];
    const over: IBorderReading = readBorder(upper, point);
    const under: IBorderReading = readBorder(lower, point);
    const inside: boolean = over.height !== null && under.height !== null &&
      point[1] < over.height && point[1] > under.height;
    const distance: number = Math.min(over.distance, under.distance) / 1000;
    const weight: number = smoothstep(-EDGE, EDGE, inside ? distance : -distance);
    if (weight > 0) {
      vertices.push(v);
      weights.push(weight);
    }
  }
  return mask(vertices, weights);
}

/** Distance from a point to one line, and the line's height at its lateral place. */
interface IBorderReading {
  readonly distance: number;
  /** Null beyond the ends of the line. */
  readonly height: number | null;
}

function readBorder(
  line: readonly AutoMovieVector3Tuple[],
  [x, y, z]: AutoMovieVector3Tuple,
): IBorderReading {
  let distance: number = Infinity;
  let height: number | null = null;
  for (let i: number = 1; i < line.length; ++i) {
    const [a, b]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [line[i - 1]!, line[i]!];
    const [dx, dy, dz]: AutoMovieVector3Tuple = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const along: number = ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) /
      (dx * dx + dy * dy + dz * dz);
    const t: number = Math.max(0, Math.min(1, along));
    distance = Math.min(distance, Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy, z - a[2] - t * dz));
    if (z >= a[2] && z <= b[2]) height = a[1] + ((z - a[2]) / dz) * dy;
  }
  return { distance, height };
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
    undefined,
    positions,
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
  if (half <= 0) return mask([], []);
  const heights0: number = skin.mouth.upper / 1000;
  const heights1: number = skin.mouth.lower / 1000;
  const reach: number = Math.max(heights0, heights1) + EDGE;
  let lowX: number = Infinity;
  let lowY: number = Infinity;
  let lowZ: number = Infinity;
  let highX: number = -Infinity;
  let highY: number = -Infinity;
  let highZ: number = -Infinity;
  for (const rim of [upper, lower]) {
    for (let i: number = 0; i < rim.length; ++i) {
      const p3: number = 3 * rim[i]!;
      const x: number = positions[p3]!;
      const y: number = positions[p3 + 1]!;
      const pz: number = positions[p3 + 2]!;
      if (x - reach < lowX) lowX = x - reach;
      if (y - reach < lowY) lowY = y - reach;
      if (pz - reach < lowZ) lowZ = pz - reach;
      if (x + reach > highX) highX = x + reach;
      if (y + reach > highY) highY = y + reach;
      if (pz + reach > highZ) highZ = pz + reach;
    }
  }
  const upperCoords: Float64Array = packRim(upper, positions);
  const lowerCoords: Float64Array = packRim(lower, positions);
  let nearDistSq: number = Infinity;
  let nearPlace: number = 0;
  // Squared distance to a rim polyline and the lateral place of the closest point.
  function measureRim(coords: Float64Array, px: number, py: number, pz: number): void {
    let best: number = Infinity;
    let place: number = 0;
    const count: number = coords.length / 3;
    for (let i: number = 0; i < count; ++i) {
      const a: number = 3 * i;
      const b: number = i + 1 < count ? a + 3 : a;
      const ax: number = coords[a]!;
      const ay: number = coords[a + 1]!;
      const az: number = coords[a + 2]!;
      const dx: number = coords[b]! - ax;
      const dy: number = coords[b + 1]! - ay;
      const dz: number = coords[b + 2]! - az;
      const span: number = dx * dx + dy * dy + dz * dz;
      let t: number = 0;
      if (span > 0) {
        const along: number = (px - ax) * dx + (py - ay) * dy + (pz - az) * dz;
        t = Math.max(0, Math.min(1, along / span));
      }
      const ex: number = px - (ax + t * dx);
      const ey: number = py - (ay + t * dy);
      const ez: number = pz - (az + t * dz);
      const distance: number = ex * ex + ey * ey + ez * ez;
      if (distance < best) {
        best = distance;
        place = az + t * dz;
      }
    }
    nearDistSq = best;
    nearPlace = place;
  }
  const vertices: number[] = [];
  const weights: number[] = [];
  const invHalf: number = 1 / half;
  const coordinates: ArrayLike<number> = skin.coordinates;
  for (let v: number = 0; v < sides.length; ++v) {
    const v3: number = 3 * v;
    if (inLining[coordinates[v3]!] === 1) continue;
    const px: number = positions[v3]!;
    if (px < lowX || px > highX) continue;
    const py: number = positions[v3 + 1]!;
    if (py < lowY || py > highY) continue;
    const pz: number = positions[v3 + 2]!;
    if (pz < lowZ || pz > highZ) continue;
    measureRim(upperCoords, px, py, pz);
    const topDistSq: number = nearDistSq;
    const topPlace: number = nearPlace;
    measureRim(lowerCoords, px, py, pz);
    const useTop: boolean = topDistSq <= nearDistSq;
    const distance: number = Math.sqrt(useTop ? topDistSq : nearDistSq);
    const place: number = useTop ? topPlace : nearPlace;
    const share: number = (place - centre) * invHalf;
    const height: number = (useTop ? heights0 : heights1) *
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

function packRim(rim: readonly number[], positions: ArrayLike<number>): Float64Array {
  const packed: Float64Array = new Float64Array(3 * rim.length);
  for (let i: number = 0; i < rim.length; ++i) {
    const src: number = 3 * rim[i]!;
    const dst: number = 3 * i;
    packed[dst] = positions[src]!;
    packed[dst + 1] = positions[src + 1]!;
    packed[dst + 2] = positions[src + 2]!;
  }
  return packed;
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
      const foot: RegExpExecArray | null = /^(left|right)(Foot|Subtalar|Midfoot|Hallux|Toe)/u.exec(
        joint,
      );
      if (foot !== null) return foot[1] === "left" ? 3 : 4;
      return 0;
    },
  );
  const leftPalm: [number, number, number] | null = palm(skin.restBones, "left", -1);
  const rightPalm: [number, number, number] | null = palm(skin.restBones, "right", 1);
  const stride: number = binding.influences ?? 4;
  const boneIndices: ArrayLike<number> = binding.boneIndices;
  const skinWeights: ArrayLike<number> = binding.weights;
  const vertices: number[] = [];
  const weights: number[] = [];
  for (let v: number = 0; v < count; ++v) {
    let s0: number = 0;
    let s1: number = 0;
    let s2: number = 0;
    let s3: number = 0;
    let s4: number = 0;
    const base: number = stride * v;
    for (let s: number = 0; s < stride; ++s) {
      const g: number = groups[boneIndices[base + s]!]!;
      const w: number = skinWeights[base + s]!;
      if (g === 0) s0 += w;
      else if (g === 1) s1 += w;
      else if (g === 2) s2 += w;
      else if (g === 3) s3 += w;
      else s4 += w;
    }
    let group: number = 0;
    let bestSum: number = s0;
    if (s1 > bestSum) { group = 1; bestSum = s1; }
    if (s2 > bestSum) { group = 2; bestSum = s2; }
    if (s3 > bestSum) { group = 3; bestSum = s3; }
    if (s4 > bestSum) { group = 4; bestSum = s4; }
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
      const axis: [number, number, number] | null = group === 1 ? leftPalm : rightPalm;
      if (axis === null) continue;
      facing = (nx * axis[0] + ny * axis[1] + nz * axis[2]) / length;
    }
    const weight: number = smoothstep(0.3, 0.8, bestSum) *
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
