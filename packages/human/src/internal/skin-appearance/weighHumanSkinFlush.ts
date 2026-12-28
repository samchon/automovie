import { HUMAN_EAR_OWNERS } from "../hair-surface/HUMAN_EAR_OWNERS";
import type { IHumanSkinSurface } from "./IHumanSkinSurface";
import { blanchHumanKnuckles } from "./blanchHumanKnuckles";
import { locateHumanFingerJoints } from "./locateHumanFingerJoints";
import { mottleHumanSkin } from "./mottleHumanSkin";
import { weighHumanEars } from "./weighHumanEars";
import { weighHumanFaceTone } from "./weighHumanFaceTone";
import { weighHumanLidMargins } from "./weighHumanLidMargins";
import { weighHumanNailFold } from "./weighHumanNailFold";
import { weighHumanSkinNear } from "./weighHumanSkinNear";

/**
 * Blood over the ordinary skin.
 *
 * It gathers in the face, the ears, the wet lining of the lids, over the joints of the
 * fingers beside the pale crests of the knuckles and in the folds around the nails, and varies over the whole skin
 * (`mottleHumanSkin`), more where there is more of it. So it can fall below zero.
 *
 * @returns Null without facial landmarks or normals.
 */
export function weighHumanSkinFlush(
  surface: IHumanSkinSurface,
): Float32Array | null {
  const { skin, positions, normals, indices, parts, face, seed }: IHumanSkinSurface = surface;
  if (face === null || normals === null) return null;
  const count: number = positions.length / 3;
  const free: Float32Array = weighHumanEars(
    positions,
    indices,
    Uint8Array.from({ length: count }, (_: unknown, v: number): number =>
      Number(HUMAN_EAR_OWNERS.has(skin.owners[skin.coordinates[3 * v]!]!)),
    ),
  );
  const lids: Float32Array = weighHumanLidMargins(skin);
  const joints: Float32Array = weighHumanSkinNear(surface, FINGERS, KNUCKLE);
  const pale: Float32Array = blanchHumanKnuckles(
    locateHumanFingerJoints(skin.restBones),
    positions,
    normals,
  );
  // Bin nail vertices into a 2.8 mm spatial grid matching weighHumanNailFold's exact support cutoff.
  const nailCells: Map<number, number[]> = new Map();
  for (const v of parts.nail.vertices) {
    const at: number = 3 * v;
    const key: number = packNailCell(
      Math.floor(positions[at]! / NAIL_REACH),
      Math.floor(positions[at + 1]! / NAIL_REACH),
      Math.floor(positions[at + 2]! / NAIL_REACH),
    );
    const cell: number[] | undefined = nailCells.get(key);
    if (cell === undefined) nailCells.set(key, [at]);
    else cell.push(at);
  }
  const lining: Uint8Array = new Uint8Array(count);
  for (const v of parts.lining) lining[v] = 1;
  const facial: [number, number] = [0, 0];
  const out: Float32Array = new Float32Array(count);
  const nailReachSq: number = NAIL_REACH * NAIL_REACH;
  for (let v: number = 0; v < count; ++v) {
    if (lining[v] === 1) continue;
    const [x, y, z]: [number, number, number] = [
      positions[3 * v]!,
      positions[3 * v + 1]!,
      positions[3 * v + 2]!,
    ];
    weighHumanFaceTone(face, x, y, z, normals[3 * v]!, facial);
    let fold: number = 0;
    // The last joint of a finger lies within three of its reaches from the nail.
    if (joints[v]! > 1e-4 && nailCells.size > 0) {
      const ci: number = Math.floor(x / NAIL_REACH);
      const cj: number = Math.floor(y / NAIL_REACH);
      const ck: number = Math.floor(z / NAIL_REACH);
      let square: number = nailReachSq;
      for (let dk: number = -1; dk <= 1; ++dk)
        for (let dj: number = -1; dj <= 1; ++dj)
          for (let di: number = -1; di <= 1; ++di) {
            const cell: number[] | undefined = nailCells.get(packNailCell(ci + di, cj + dj, ck + dk));
            if (cell === undefined) continue;
            for (let k: number = 0; k < cell.length; ++k) {
              const at: number = cell[k]!;
              const dx: number = x - positions[at]!;
              const dy: number = y - positions[at + 1]!;
              const dz: number = z - positions[at + 2]!;
              const dSq: number = dx * dx + dy * dy + dz * dz;
              if (dSq < square) square = dSq;
            }
          }
      if (square < nailReachSq) fold = weighHumanNailFold(Math.sqrt(square));
    }
    const red: number = Math.max(
      facial[0] + free[v]! * (EAR - facial[0]),
      JOINT * joints[v]! * (1 - pale[v]!),
      LID * lids[v]!,
      FOLD * fold,
    );
    out[v] =
      Math.min(1, red + BLOOD * (0.5 + red) * mottleHumanSkin(x, y, z, seed));
  }
  return out;
}

const FINGERS: RegExp = /(Thumb|Index|Middle|Ring|Little)(Metacarpal|Proximal|Intermediate|Distal)$/u;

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

/** Exact outer support distance of weighHumanNailFold, metres. */
const NAIL_REACH: number = 0.0028;

/** Pack signed nail-grid cell coordinates into one exact IEEE-754 integer key. */
function packNailCell(i: number, j: number, k: number): number {
  return ((i + NAIL_CELL_BIAS) * NAIL_CELL_STRIDE + (j + NAIL_CELL_BIAS)) * NAIL_CELL_STRIDE + (k + NAIL_CELL_BIAS);
}

const NAIL_CELL_BIAS: number = 16384;
const NAIL_CELL_STRIDE: number = 32768;
