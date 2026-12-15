import type { IAutoMoviePinStanceTargets } from "@automovie/interface";

import type { AutoMovieCoreMotionPlanting } from "../../motion/retarget/AutoMovieCoreMotionPlanting";
import { preparePinLegs } from "./preparePinLegs";

/**
 * Prepare legs on a clock and a ground, which group each leg's stance into inclusive runs and assign one fixed model-frame
 * contact per run. On a timed support change, the prior target survives while
 * it remains supported at the same height. A run beginning at frame zero
 * resumes an authoritative opening target; otherwise its first foot supplies XZ
 * and sampled ground supplies Y. Parallel times/FK arrays are caller-admitted.
 */
export function plantingPreparePinStanceTargets(
  props: Omit<
    IAutoMoviePinStanceTargets.IProps,
    "resolved" | "openingTargets"
  >,
): AutoMovieCoreMotionPlanting.PinStance {
  return preparePinLegs(props)(props.times);
}
