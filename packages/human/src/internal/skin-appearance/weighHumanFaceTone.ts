import type { IHumanFaceLandmarks } from "../skin-relief/IHumanFaceLandmarks";
import { smoothHumanRelief } from "../skin-relief/smoothHumanRelief";
import { unwrapHumanFacePoint } from "../skin-relief/unwrapHumanFacePoint";
import { weighHumanFaceSkin } from "../skin-relief/weighHumanFaceSkin";
import { noiseHumanIris } from "./noiseHumanIris";

/**
 * Weigh how far one point of the face departs from the ordinary skin.
 *
 * The cheek's flush, the shade under the eye and the mottling take their places
 * and shapes from HumanGenProc's `colour.wgsl`
 * (SamG-Coder/HumanGenProc@63a1591eea, crates/body-render/src/colour.wgsl, MIT).
 * Its head is registered to the wearer by the eye centre and the line of the
 * lips. The source multiplies the colour directly. Here the weights blend toward
 * colours of `prepareHumanSkinTone`, so they hold for every pigmentation.
 *
 * ESTIMATE: the nose's flush.
 *
 * @param face Wearer's landmarks.
 * @param x Forward rest place, metres.
 * @param y Upward rest place, metres.
 * @param z Rightward rest place, metres.
 * @param facing Forward component of the unit surface normal.
 * @param out Receives the flush and the shade.
 * @param seed Pattern of the mottling, an unsigned 32-bit integer.
 */
export function weighHumanFaceTone(
  face: Pick<
    IHumanFaceLandmarks,
    "axis" | "eye" | "foreheadTop" | "menton" | "mouthLine" | "radius"
  >,
  x: number,
  y: number,
  z: number,
  facing: number,
  out: [number, number],
  seed: number = 0,
): void {
  const bare: number = weighHumanFaceSkin(face, 1000 * y, facing);
  if (bare === 0) {
    out[0] = 0;
    out[1] = 0;
    return;
  }
  const across: number = unwrapHumanFacePoint(face, x, z) * EYE[0] / face.eye[0];
  const u: number = Math.abs(across);
  const v: number = SEAM + (1000 * y - face.mouthLine) *
    (EYE[1] - SEAM) / (face.eye[1] - face.mouthLine);
  const flush: number = Math.min(1,
    bell((u - 44) / 23, (v - 1573) / 20) + 0.7 * bell(u / 14, (v - 1561) / 11));
  const lid: number = (u - 32) / 18;
  const under: number = v - 1585 - 6 * lid * lid;
  const mottle: number = UNEVEN * (0.42 + flush) *
    (noiseHumanIris(0.13 * across, 0.13 * v, MOTTLE + seed) - 0.5);
  out[0] = bare * (flush + mottle);
  out[1] = bare * (1 - smoothHumanRelief(0.55, 1.23, Math.abs(lid))) *
    Math.exp(-0.029 * Math.LN2 * under * under);
}

function bell(a: number, b: number): number {
  return Math.exp(-a * a - b * b);
}

/** Eye centre of the source's head, millimetres. */
const EYE: readonly [number, number] = [32.8, 1597.7];

/** Height of the line of the lips on the source's head, millimetres. */
const SEAM: number = 1538;

/**
 * Spread of the mottling over the flush it breaks up. The source spreads green,
 * where blood shows most, by 0.31 octaves at full strength and draws people
 * from none to 0.85 of it. The middle of them, 0.0913 in natural logarithm, is
 * divided by the 0.22 that the full flush of `HUMAN_SKIN_REGION_PIGMENT` takes
 * from green at the blood of `humanSkinReflectance`'s ordinary skin, 0.02.
 */
const UNEVEN: number = 0.415;

/** Own: noise stream. */
const MOTTLE: number = 53;
