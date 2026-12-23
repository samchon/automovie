import type { IHumanFaceLandmarks } from "../skin-relief/IHumanFaceLandmarks";
import { unwrapHumanFacePoint } from "../skin-relief/unwrapHumanFacePoint";
import { weighHumanFaceSkin } from "../skin-relief/weighHumanFaceSkin";

/**
 * Strength of the skin's reflection at one point over that of the body.
 *
 * The nose, the middle of the lips and chin, and the forehead carry more oil
 * than the cheeks. Their places, extents and share come from `sampleSkin` of
 * Humanoit's src/skin/material.js at ab8ca9cf (MIT): at its defaults the body
 * reflects 0.28 of 0.61 and the middle of the face 0.42 of 0.42 more. The
 * source's head is registered to the wearer by the eye and the line of the lips.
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
    "axis" | "eye" | "foreheadTop" | "menton" | "mouthLine" | "radius"
  >,
  x: number,
  y: number,
  z: number,
  facing: number,
): number {
  const bare: number = weighHumanFaceSkin(face, 1000 * y, facing);
  if (bare === 0) return 1;
  const u: number = unwrapHumanFacePoint(face, x, z) * EYE[0] / face.eye[0];
  const v: number = SEAM + (1000 * y - face.mouthLine) *
    (EYE[1] - SEAM) / (face.eye[1] - face.mouthLine);
  const middle: number = Math.min(1,
    bell(u / 16, (v + 18) / 29) + bell(u / 45, (v - 30) / 24));
  return 1 + (bare * middle * 0.42 * 0.42) / (0.28 * 0.61);
}

function bell(a: number, b: number): number {
  return Math.exp(-a * a - b * b);
}

/** Middle of the source's under-eye patch across, and height of its inner corner of the eye, millimetres. */
const EYE: readonly [number, number] = [32, 5.7];

/** Height of the line of the source's lips, millimetres. */
const SEAM: number = -63.4;
