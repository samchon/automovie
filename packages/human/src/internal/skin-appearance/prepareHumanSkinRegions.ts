import type {
  IAutoMovieMeshSkin,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { HUMAN_EAR_OWNERS } from "../hair-surface/HUMAN_EAR_OWNERS";
import type { IHumanFaceLandmarks } from "../skin-relief/IHumanFaceLandmarks";
import { locateHumanFaceLandmarks } from "../skin-relief/locateHumanFaceLandmarks";
import { HUMAN_MOUTH_LINING_OWNERS } from "../skin-rig/HUMAN_MOUTH_LINING_OWNERS";
import type { IPreparedMeshBuffers } from "../skin-rig/archive/IPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import type { IHumanLipWeight } from "./IHumanLipWeight";
import type { IHumanSkinAppearanceSkin } from "./IHumanSkinAppearanceSkin";
import type { IHumanSkinMask } from "./IHumanSkinMask";
import type { IHumanSkinRegions } from "./IHumanSkinRegions";
import { mottleHumanSkin } from "./mottleHumanSkin";
import { placeHumanNails } from "./placeHumanNails";
import { prepareHumanLipWeight } from "./prepareHumanLipWeight";
import { weighHumanEars } from "./weighHumanEars";
import { weighHumanFaceTone } from "./weighHumanFaceTone";
import { weighHumanLidMargins } from "./weighHumanLidMargins";
import { weighHumanNailBed } from "./weighHumanNailBed";
import { weighHumanNailFold } from "./weighHumanNailFold";

/**
 * Locate the oral lining, the vermilion, the glabrous skin, the tones of the
 * face and the nails once on one immutable rest generation.
 *
 * The lining is read from its surface owners.
 *
 * `prepareHumanLipWeight` tells the vermilion.
 *
 * Glabrous skin takes the summed skin weight `w` of one hand's or foot's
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
 * Absent rims, skin weights, normals or hand joints leave that region empty.
 *
 * @param seed Pattern of the uneven colour, an unsigned 32-bit integer.
 */
export function prepareHumanSkinRegions(
  skin: IHumanSkinAppearanceSkin,
  seed: number = 0,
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
  const vermilion: IHumanLipWeight | null = prepareHumanLipWeight(
    skin,
    positions,
    indices,
    inLining,
  );
  return {
    lining: Uint32Array.from(lining),
    vermilion,
    lip: vermilion === null ? mask([], []) : weighLip(positions, vermilion, (
      v: number,
    ): number =>
      vermilion.owners[skin.coordinates[3 * v]!]!),
    wet: vermilion === null ? mask([], []) : weighLip(positions, vermilion, (
      v: number,
    ): number => vermilion.wet[v]!),
    palm: glabrous(skin, positions, normals, count),
    ...complexion(skin, positions, indices, normals, inLining, seed),
    ...nails(skin, positions, normals, indices),
  };
}

/**
 * Blood and melanin over the ordinary skin and the shade under the eyes.
 *
 * The blood gathers in the face, the ears, the wet lining of the lids, over the joints of
 * the fingers and in the folds around the nails.
 * Both pigments vary over the whole skin by patterns of their own
 * (`mottleHumanSkin`), the blood more where there is more of it.
 */
function complexion(
  skin: IHumanSkinAppearanceSkin,
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  normals: ArrayLike<number> | null,
  inLining: Uint8Array,
  seed: number,
): Pick<IHumanSkinRegions, "flush" | "shade" | "tan"> {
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
    return { flush: mask([], []), tan: mask([], []), shade: mask([], []) };
  const joints: readonly IAutoMovieResolvedBone[] = skin.restBones.filter(
    (bone: IAutoMovieResolvedBone): boolean =>
      /(Thumb|Index|Middle|Ring|Little)(Metacarpal|Proximal|Intermediate|Distal)$/u.test(
        bone.bone,
      ),
  );
  const ears: Uint8Array = Uint8Array.from(
    skin.owners,
    (name: string): number => Number(HUMAN_EAR_OWNERS.has(name)),
  );
  const free: Float32Array = weighHumanEars(
    positions,
    indices,
    Uint8Array.from(
      { length: positions.length / 3 },
      (_: unknown, v: number): number => ears[skin.coordinates[3 * v]!]!,
    ),
  );
  const flush: [number[], number[]] = [[], []];
  const tan: [number[], number[]] = [[], []];
  const shade: [number[], number[]] = [[], []];
  const weights: [number, number] = [0, 0];
  const lids: Float32Array = weighHumanLidMargins(skin);
  const plates: readonly (readonly [number, number, number])[] = Array.from(lids, (
    _: number,
    v: number,
  ): number => v)
    .filter((v: number): boolean => skin.owners[skin.coordinates[3 * v]!]!.endsWith(".nail"))
    .map((v: number): readonly [number, number, number] => [positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!]);
  for (let v: number = 0; v < positions.length / 3; ++v) {
    const v3: number = 3 * v;
    const owner: number = skin.coordinates[v3]!;
    if (inLining[owner] === 1) continue;
    weighHumanFaceTone(
      face,
      positions[v3]!,
      positions[v3 + 1]!,
      positions[v3 + 2]!,
      normals[v3]!,
      weights,
    );
    const at: [number, number, number] = [
      positions[v3]!,
      positions[v3 + 1]!,
      positions[v3 + 2]!,
    ];
    const joint: number = nearJoint(joints, at);
    const red: number = Math.max(
      weights[0] + free[v]! * (EAR - weights[0]), JOINT * joint, LID * lids[v]!,
      // The last joint of a finger lies within three of its reaches from the nail.
      joint > 1e-4 ? FOLD * weighHumanNailFold(Math.sqrt(plates.reduce((
        least: number,
        [x, y, z]: readonly [number, number, number],
      ): number =>
        Math.min(least, (at[0] - x) ** 2 + (at[1] - y) ** 2 + (at[2] - z) ** 2), Infinity))) : 0,
    );
    flush[0].push(v);
    flush[1].push(
      Math.min(1, red + BLOOD * (0.5 + red) * mottleHumanSkin(...at, seed)),
    );
    tan[0].push(v);
    tan[1].push(MELANIN * mottleHumanSkin(...at, seed + STREAM));
    if (weights[1] !== 0) {
      shade[0].push(v);
      shade[1].push(weights[1]);
    }
  }
  return { flush: mask(...flush), tan: mask(...tan), shade: mask(...shade) };
}

/** How near a rest point lies to a joint of a finger, from zero to one. */
function nearJoint(
  joints: readonly IAutoMovieResolvedBone[],
  [x, y, z]: readonly [number, number, number],
): number {
  let square: number = Infinity;
  for (const { worldPosition } of joints)
    square =
      Math.min(square, (x - worldPosition.x) ** 2 + (y - worldPosition.y) ** 2 + (z - worldPosition.z) ** 2);
  return Math.exp(-square / (KNUCKLE * KNUCKLE));
}

/** Bed and free edge of every nail, whose stations rise from its root to its edge. */
function nails(
  skin: IHumanSkinAppearanceSkin,
  positions: ArrayLike<number>,
  normals: ArrayLike<number> | null,
  indices: ArrayLike<number>,
): Pick<IHumanSkinRegions, "edge" | "nail" | "nailPlaces" | "nailSides" | "nailRoots"> {
  const plate: Uint8Array = Uint8Array.from(
    skin.owners,
    (name: string): number => Number(name.endsWith(".nail")),
  );
  const nail: [number[], number[]] = [[], []];
  const edge: [number[], number[]] = [[], []];
  const { places, sides, roots }: ReturnType<typeof placeHumanNails> =
    placeHumanNails(positions, normals, indices, skin.coordinates, plate);
  for (let v: number = 0; v < places.length; ++v) {
    if (plate[skin.coordinates[3 * v]!] !== 1) continue;
    const bed: number = weighHumanNailBed(places[v]!, sides[v]!);
    nail[0].push(v);
    nail[1].push(bed);
    edge[0].push(v);
    edge[1].push(1 - bed);
  }
  return {
    nail: mask(...nail),
    edge: mask(...edge),
    nailPlaces: places,
    nailSides: sides,
    nailRoots: roots,
  };
}

/** ESTIMATE: share of the full flush that an ear takes. */
const EAR: number = 0.9;

/** ESTIMATE: share of the full flush on the wet lining of a lid. */
const LID: number = 1;

/** ESTIMATE: share of the full flush in the fold around a nail. */
const FOLD: number = 0.8;

/** ESTIMATE: share of the full flush over the joint of a finger. */
const JOINT: number = 0.55;

/** ESTIMATE: reach of the flush from the middle of a finger's joint, metres. */
const KNUCKLE: number = 0.0125;

/** ESTIMATE: spread of the blood between its patches, over the full flush. */
const BLOOD: number = 0.5;

/** ESTIMATE: spread of the melanin between its patches, over the full tan. */
const MELANIN: number = 0.8;

/** Own: step from the pattern of the blood to that of the melanin. */
const STREAM: number = 15485863;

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

/** The vermilion's share at every vertex that holds a part of it. */
function weighLip(
  positions: ArrayLike<number>,
  { weigh }: IHumanLipWeight,
  held: (vertex: number) => number,
): IHumanSkinMask {
  const vertices: number[] = [];
  const weights: number[] = [];
  for (let v3: number = 0; v3 < positions.length; v3 += 3) {
    const part: number = held(v3 / 3);
    if (part === 0) continue;
    const weight: number = part *
      weigh(positions[v3]!, positions[v3 + 1]!, positions[v3 + 2]!);
    if (weight === 0) continue;
    vertices.push(v3 / 3);
    weights.push(weight);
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
