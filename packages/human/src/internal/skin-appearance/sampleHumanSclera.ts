import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";

import { HUMAN_SCLERA_WHITE } from "./HUMAN_SCLERA_WHITE";

/**
 * Evaluate the linear albedo of the white of an eye at one point, under its tissue.
 *
 * ESTIMATE: the white loses 22 percent at the limbus over 0.12 iris radii, takes a
 * soft upper-lid ambient shadow above the gaze midline (`y > 0.15`), softens gently
 * toward the lower lid pocket (`y < -0.4`), and carries subtle medial/lateral canthal
 * corner ambient occlusion beyond `r = 1.25` iris radii so the globe sits naturally
 * inside the orbital socket.
 *
 * Behind the globe's equator, which no opening of the lids shows, the white
 * returns to the prepared colour.
 *
 * @param x Lateral place, iris radii from the gaze axis.
 * @param y Upward place, iris radii.
 * @param equator Radius of the globe, iris radii.
 * @param sclera Linear albedo of the prepared eye material.
 * @param tint Linear factors of its tissue there (`tintHumanSclera`).
 * @param out Receives the linear albedo.
 * @param offset First channel of this pixel when reading a full tissue image.
 */
export function sampleHumanSclera(
  x: number,
  y: number,
  equator: number,
  sclera: readonly [number, number, number],
  tint: ArrayLike<number>,
  out: [number, number, number],
  offset: number = 0,
): void {
  const r: number = AutoMovieGeometryMath.hypot(x, y);
  const shown: number = 1 - AutoMovieGeometryUnitStepOperations.smoothstepBetween(equator, 1.15 * equator, r);
  if (shown === 0) {
    for (let c: number = 0; c < 3; ++c) out[c] = sclera[c]!;
    return;
  }
  const limbal: number = 1 -
    LIMBAL_SHADOW * (1 -
    AutoMovieGeometryUnitStepOperations.smoothstepBetween(1, LIMBAL_END, r));
  // Natural ambient shadow cast by the upper eyelid overhang, lower-rim pocket, and canthal corners.
  const upperLid: number = 1 -
    UPPER_LID_SHADOW * AutoMovieGeometryUnitStepOperations.smoothstepBetween(UPPER_LID_START, UPPER_LID_END, y);
  const lowerLid: number = 1 -
    LOWER_LID_SHADOW * AutoMovieGeometryUnitStepOperations.smoothstepBetween(LOWER_LID_START, LOWER_LID_END, y);
  const canthal: number = 1 -
    CANTHAL_SHADOW * AutoMovieGeometryUnitStepOperations.smoothstepBetween(CANTHAL_START, equator, r);
  const shade: number = limbal * upperLid * lowerLid * canthal;
  for (let c: number = 0; c < 3; ++c) {
    const lit: number = sclera[c]! * shade * HUMAN_SCLERA_WHITE[c]! * tint[offset + c]!;
    out[c] = sclera[c]! + (lit - sclera[c]!) * shown;
  }
}

/** ESTIMATE: scleral darkening right beside the limbal ring and its fade radius, iris radii. */
const LIMBAL_SHADOW: number = 0.22;
const LIMBAL_END: number = 1.12;

/** ESTIMATE: superior-lid overhang ambient shadow depth and vertical ramp, iris radii. */
const UPPER_LID_SHADOW: number = 0.42;
const UPPER_LID_START: number = 0.15;
const UPPER_LID_END: number = 1.1;

/** ESTIMATE: inferior-lid pocket ambient falloff depth and vertical ramp, iris radii. */
const LOWER_LID_SHADOW: number = 0.1;
const LOWER_LID_START: number = -0.4;
const LOWER_LID_END: number = -1.2;

/** ESTIMATE: medial and lateral canthal corner ambient occlusion depth and start radius, iris radii. */
const CANTHAL_SHADOW: number = 0.16;
const CANTHAL_START: number = 1.25;
