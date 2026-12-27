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
  const plates: readonly number[] = Array.from(
    parts.nail.vertices,
    (v: number): number => 3 * v,
  );
  const lining: Uint8Array = new Uint8Array(count);
  for (const v of parts.lining) lining[v] = 1;
  const facial: [number, number] = [0, 0];
  const out: Float32Array = new Float32Array(count);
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
    if (joints[v]! > 1e-4) {
      let square: number = Infinity;
      for (const at of plates) {
        const dx: number = x - positions[at]!;
        const dy: number = y - positions[at + 1]!;
        const dz: number = z - positions[at + 2]!;
        square = Math.min(square, dx * dx + dy * dy + dz * dz);
      }
      fold = weighHumanNailFold(Math.sqrt(square));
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
