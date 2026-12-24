import { smoothHumanRelief } from "../skin-relief/smoothHumanRelief";
import { HUMAN_CONJUNCTIVA_RATIO } from "./HUMAN_CONJUNCTIVA_RATIO";
import { HUMAN_SCLERA_WHITE } from "./HUMAN_SCLERA_WHITE";

/**
 * Evaluate the linear albedo of the white of an eye at one point, without its vessels.
 *
 * - The conjunctiva reddens the white toward the corners of the eye by
 *   `HUMAN_CONJUNCTIVA_RATIO`. ESTIMATE: where it starts.
 * - ESTIMATE: the white loses 22 percent at the limbus over 0.12 iris radii.
 *
 * Behind the globe's equator, which no opening of the lids shows, the white
 * returns to the prepared colour.
 *
 * @param x Lateral place, iris radii from the gaze axis.
 * @param y Upward place, iris radii.
 * @param equator Radius of the globe, iris radii.
 * @param sclera Linear albedo of the prepared eye material.
 * @param out Receives the linear albedo.
 */
export function sampleHumanSclera(
  x: number,
  y: number,
  equator: number,
  sclera: readonly [number, number, number],
  out: [number, number, number],
): void {
  const r: number = Math.hypot(x, y);
  const shown: number = 1 - smoothHumanRelief(equator, 1.15 * equator, r);
  if (shown === 0) {
    for (let c: number = 0; c < 3; ++c) out[c] = sclera[c]!;
    return;
  }
  const corner: number = smoothHumanRelief(1.1, 1.9, Math.abs(x));
  const shade: number = 1 - 0.22 * (1 - smoothHumanRelief(1, 1.12, r));
  for (let c: number = 0; c < 3; ++c) {
    const white: number = HUMAN_SCLERA_WHITE[c]! * (1 + corner * (HUMAN_CONJUNCTIVA_RATIO[c]! - 1));
    const lit: number = sclera[c]! * shade * white;
    out[c] = sclera[c]! + (lit - sclera[c]!) * shown;
  }
}
