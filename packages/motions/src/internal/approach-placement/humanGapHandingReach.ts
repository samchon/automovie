import type { IAutoMovieBodyMeasure } from "@automovie/interface";

import { HUMAN_GAP_HANDING_ELBOW as HANDING_ELBOW } from "./HUMAN_GAP_HANDING_ELBOW";
import type { HumanGapReachMeasure as ReachMeasure } from "./HumanGapReachMeasure";

/**
 * The horizontal reach from the front of the chest to the palm when the elbow
 * is flexed by `HANDING_ELBOW` and the palm is at a height.
 *
 * The shoulder-to-palm distance follows the law of cosines over the upper arm
 * and the forearm plus 0.4 of the hand (the palm's centre), at the interior
 * elbow angle `180 - flexion`; its horizontal share at the height difference
 * is reduced by half the chest depth, the shoulder joint's distance behind
 * the chest's front.
 * Parameter measure: The person.
 * Parameter height: The palm's height, metres.
 * Returns: Metres, possibly negative when the palm cannot reach that height
 * ahead.
 */
export function humanGapHandingReach(
  measure: Pick<IAutoMovieBodyMeasure, ReachMeasure>,
  height: number,
): number {
  const a: number = measure.upperArm;
  const b: number = measure.forearm + 0.4 * measure.hand;
  const flexion: number = (HANDING_ELBOW * Math.PI) / 180;
  const d: number = Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(flexion));
  const dy: number = measure.shoulderHeight - height;
  return Math.sqrt(Math.max(0, d * d - dy * dy)) - measure.chestDepth / 2;
}
