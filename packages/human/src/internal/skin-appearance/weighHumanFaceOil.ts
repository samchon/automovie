import type { IHumanFaceLandmarks } from "../skin-relief/IHumanFaceLandmarks";
import { smoothHumanRelief } from "../skin-relief/smoothHumanRelief";
import { unwrapHumanFacePoint } from "../skin-relief/unwrapHumanFacePoint";
import { weighHumanFaceSkin } from "../skin-relief/weighHumanFaceSkin";

/**
 * Strength of the skin's reflection at one point over that of the body.
 *
 * The forehead and the strip down the nose to the chin carry more oil than the
 * cheeks. The strip is as wide as the wearer's nose, and the forehead's field
 * lies between their brows and the top of the forehead. The share comes from
 * `sampleSkin` of Humanoit's src/skin/material.js at ab8ca9cf (MIT): at its
 * defaults the body reflects 0.28 of 0.61 and the middle of the face 0.42 of
 * 0.42 more.
 *
 * ESTIMATE: the widths of the passages.
 *
 * @param face Wearer's landmarks.
 * @param x Forward rest place, metres.
 * @param y Upward rest place, metres.
 * @param z Rightward rest place, metres.
 * @param facing Forward component of the unit surface normal.
 * @returns One on the body, about two in the middle of the face.
 */
export function weighHumanFaceOil(
  face: Pick<
    IHumanFaceLandmarks,
    "axis" | "browPeak" | "eyeOuter" | "foreheadTop" | "menton" | "noseWing" | "radius"
  >,
  x: number,
  y: number,
  z: number,
  facing: number,
): number {
  const v: number = 1000 * y;
  const bare: number = weighHumanFaceSkin(face, v, facing);
  if (bare === 0) return 1;
  const u: number = Math.abs(unwrapHumanFacePoint(face, x, z));
  const strip: number = smoothHumanRelief(1.7 * face.noseWing[0], 0.4 * face.noseWing[0], u);
  const forehead: number = smoothHumanRelief(1.3 * face.eyeOuter[0], 0.4 * face.eyeOuter[0], u) *
    smoothHumanRelief(face.browPeak[1] - 6, face.browPeak[1] + 8, v);
  const middle: number = 1 - (1 - strip) * (1 - forehead);
  return 1 + (bare * middle * 0.42 * 0.42) / (0.28 * 0.61);
}
