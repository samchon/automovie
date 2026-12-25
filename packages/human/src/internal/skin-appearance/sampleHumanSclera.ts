import { AutoMovieGeometryMath, AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";

import { HUMAN_SCLERA_WHITE } from "./HUMAN_SCLERA_WHITE";

/**
 * Evaluate the linear albedo of the white of an eye at one point, under its tissue.
 *
 * ESTIMATE: the white loses 22 percent at the limbus over 0.12 iris radii, takes a
 * soft upper-lid ambient shadow above the gaze midline (`y > 0.15`), and softens
 * gently toward the lower lid pocket (`y < -0.4`).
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
 */
export function sampleHumanSclera(
  x: number,
  y: number,
  equator: number,
  sclera: readonly [number, number, number],
  tint: ArrayLike<number>,
  out: [number, number, number],
): void {
  const r: number = AutoMovieGeometryMath.hypot(x, y);
  const shown: number = 1 - U.smoothstepBetween(equator, 1.15 * equator, r);
  if (shown === 0) {
    for (let c: number = 0; c < 3; ++c) out[c] = sclera[c]!;
    return;
  }
  const limbal: number = 1 - 0.22 * (1 - U.smoothstepBetween(1, 1.12, r));
  // Natural ambient shadow cast by the upper eyelid overhang and subtle lower-rim pocket falloff.
  const upperLid: number = 1 - 0.30 * U.smoothstepBetween(0.15, 1.1, y);
  const lowerLid: number = 1 - 0.10 * U.smoothstepBetween(-0.4, -1.2, y);
  const shade: number = limbal * upperLid * lowerLid;
  for (let c: number = 0; c < 3; ++c) {
    const lit: number = sclera[c]! * shade * HUMAN_SCLERA_WHITE[c]! * tint[c]!;
    out[c] = sclera[c]! + (lit - sclera[c]!) * shown;
  }
}
