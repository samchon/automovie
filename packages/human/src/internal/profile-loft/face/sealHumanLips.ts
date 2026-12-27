import { AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";

import type { IHumanMouth } from "./IHumanMouth";

/**
 * Bring the closed lips together. The slit between them is cut as wide as the
 * mesh can hold it, and both walls then move to the line between them.
 *
 * @param positions The skin in metres: forward, up and right. They change in place.
 */
export function sealHumanLips(
  mouth: IHumanMouth,
  positions: Float64Array,
): void {
  const { cut, open } = mouth.slit;
  const spread: number = Math.max(2 * cut, SPREAD * 2 * mouth.half);
  for (let i: number = 0; i < positions.length; i += 3) {
    const side: number = Math.abs(1000 * positions[i + 2]!) / mouth.half;
    if (side >= 1) continue;
    const off: number = 1000 * positions[i + 1]! - mouth.middle(side);
    if (Math.abs(off) >= spread) continue;
    const [, ahead] = mouth.contact(side);
    const behind: number = (ahead -
      1000 * positions[i]!) /
      mouth.slit.behind(side);
    if (behind >= open.to) continue;
    const share: number = U.smoothstepBetween(0, 1, (spread - Math.abs(off)) / (spread - cut)) * U.smoothstepBetween(0, 1, (1 - side) / FADE)
      * U.smoothstepBetween(0, 1, (open.to - behind) / (open.to - open.from));
    positions[i +
      1]! -=
      Math.sign(off) * Math.min(Math.max(0, Math.abs(off) - APART / 2), share * (cut - APART / 2)) / 1000;
  }
}
/**
 * Lips at rest touch, so both walls lie on one line. A thousandth of a millimetre
 * keeps each on its own side, by which the upper lip is told from the lower one.
 */
const APART: number = 0.001;
/** The skin of the lips takes up the way over this distance from the line between them, as a share of the mouth's width. */
const SPREAD: number = 0.057;

/** Past the end of the slit the way fades over this share of half the mouth. */
const FADE: number = 0.1;
