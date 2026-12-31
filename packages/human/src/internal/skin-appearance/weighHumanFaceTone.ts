import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";

import type { IHumanFaceLandmarks } from "../skin-relief/IHumanFaceLandmarks";
import { unwrapHumanFacePoint } from "../skin-relief/unwrapHumanFacePoint";

/**
 * Weigh how far one point of the face departs from the ordinary skin.
 *
 * The whole face holds more blood than the body. In four groups of people its
 * a* lay 3.4 to 6.2 CIELAB units over the inner arm's, and the forehead's and
 * the cheek's differed by less than 0.4 (Xiao et al. 2017, "Characterising the
 * variations in ethnic skin colours", Skin Res Technol 23:21-29). So a flush
 * covers the face and only leans toward the cheeks and the nose. It runs out
 * over the scalp, behind the ears and under the jaw.
 *
 * Every place lies between the wearer's own landmarks. The cheek's flush sits
 * under the outer half of the eye, between the eye and the base of the nose.
 * The nose's sits on its tip and its wings. The shade lies in the trough that
 * runs under the lower lid from the inner to the outer corner.
 *
 * ESTIMATE: the shares of the cheek and the nose, and the extents.
 *
 * @param face Wearer's landmarks.
 * @param x Forward rest place, metres.
 * @param y Upward rest place, metres.
 * @param z Rightward rest place, metres.
 * @param facing Forward component of the unit surface normal.
 * @param out Receives the flush and the shade.
 */
export function weighHumanFaceTone(
  face: Pick<
    IHumanFaceLandmarks,
    "axis" | "eye" | "eyeOuter" | "foreheadTop" | "menton" | "mouthLine" | "noseBase" | "noseWing" | "radius"
  >,
  x: number,
  y: number,
  z: number,
  facing: number,
  out: [number, number],
): void {
  const v: number = 1000 * y;
  const height: number = face.eye[1] - face.mouthLine;
  const bare: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(-0.8, 0.1, facing) *
    AutoMovieGeometryUnitStepOperations.smoothstepBetween(face.menton - 0.35 * height, face.menton + 0.15 * height, v) *
    AutoMovieGeometryUnitStepOperations.smoothstepBetween(face.foreheadTop + 0.35 * height, face.foreheadTop - 0.1 * height, v);
  if (bare === 0) {
    out[0] = 0;
    out[1] = 0;
    return;
  }
  const u: number = Math.abs(unwrapHumanFacePoint(face, x, z));
  const nose: number = face.eye[1] - face.noseBase;
  const cheek: number = bell(
    (u - (face.eye[0] + face.eyeOuter[0]) / 2) / (0.75 * face.eye[0]),
    (v - face.noseBase - 0.35 * nose) / (0.6 * nose),
  );
  const tip: number = bell(
    u / face.noseWing[0],
    (v - face.noseBase - 0.12 * nose) / (0.35 * nose),
  );
  out[0] = bare * Math.min(1, FACE + CHEEK * cheek + NOSE * tip);
  const lid: number = (u - face.eye[0]) / (face.eyeOuter[0] - face.eye[0]);
  // The trough rises toward both corners.
  const under: number = (v - face.eye[1] +
    TROUGH * height * (1 -
    0.35 * lid * lid)) /
    (0.13 *
    height);
  out[1] =
    bare * SHADE * (1 -
    AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.5, 1.5, Math.abs(lid))) * AutoMovieGeometryMath.exp(-under * under);
}

function bell(a: number, b: number): number {
  return AutoMovieGeometryMath.exp(-a * a - b * b);
}

/** ESTIMATE: share of the full flush that covers the whole face. */
const FACE: number = 0.6;

/** ESTIMATE: what the cheek adds. */
const CHEEK: number = 0.3;

/** ESTIMATE: what the nose adds. */
const NOSE: number = 0.3;

/** ESTIMATE: depth of the trough under the eye's centre, over the height from the lips to the eye. */
const TROUGH: number = 0.21;

/**
 * ESTIMATE: usual share of the shade. `HUMAN_SHADE_REFLECTANCE` was measured on
 * women who had dark circles.
 */
const SHADE: number = 0.45;
