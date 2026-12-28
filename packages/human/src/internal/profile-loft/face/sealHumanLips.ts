import { AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";

import { HUMAN_LIP_SLIT_END } from "./HUMAN_LIP_SLIT_END";
import type { IHumanMouth } from "./IHumanMouth";

/**
 * Bring the closed lips together. The slit between them is cut as wide as the
 * mesh can hold it, and both walls then move to the line between them, with the
 * round edges at which they go over into the front of the lips. An edge that
 * stayed behind would show the cells of the mesh as teeth along the line.
 *
 * @param positions The skin in metres: forward, up and right. They change in place.
 */
export function sealHumanLips(
  mouth: IHumanMouth,
  positions: Float64Array,
): void {
  const { cut, open } = mouth.slit;
  const spread: number = Math.max(2 * cut, SPREAD * 2 * mouth.half);
  const fullClosed: number = CLOSED * cut;
  for (let i: number = 0; i < positions.length; i += 3) {
    const side: number = Math.abs(1000 * positions[i + 2]!) / mouth.half;
    if (side >= CORNER_END) continue;
    const off: number = 1000 * positions[i + 1]! - mouth.middle(side);
    const far: number = Math.abs(off);
    if (far >= spread) continue;
    const [, ahead] = mouth.contact(side);
    const behind: number = (ahead -
      1000 * positions[i]!) /
      mouth.slit.behind(side);
    if (behind >= open.to) continue;
    // Fade both the seal weight and its flat pinch width quickly past the slit end so solid
    // cheek skin outside the commissures is never crimped into horizontal hook creases.
    const lateral: number = U.smoothstepBetween(0, 1, (CORNER_END - side) / (CORNER_END - HUMAN_LIP_SLIT_END));
    const share: number = lateral
      * U.smoothstepBetween(0, 1, (open.to - behind) / (open.to - open.from));
    const closed: number = fullClosed * lateral;
    const run: number = (spread - closed) / spread;
    const way: number = Math.max(0, (far - closed) / (spread - closed));
    const stays: number = APART / 2 * far / cut + spread * way * way * (3 - run - (2 - run) * way);
    positions[i + 1]! -= Math.sign(off) * share * (far - Math.min(far, stays)) / 1000;
  }
}
/**
 * Lips at rest touch, so both walls lie on one line. A thousandth of a millimetre
 * keeps each on its own side, by which the upper lip is told from the lower one.
 */
const APART: number = 0.001;
/** The skin of the lips takes up the way over this distance from the line between them, as a share of the mouth's width. */
const SPREAD: number = 0.06;
/** The lips lie together up to this multiple of half the cut. ESTIMATE: its walls and the round of their edges, 0.4 mm wide on a cut of 0.9 mm. */
const CLOSED: number = 1.4;
/** Share of half mouth width beyond which solid corner skin stays untouched so no horizontal hook crease forms past the slit end. ESTIMATE. */
const CORNER_END: number = 0.97;
