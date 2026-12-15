import type {
  IAutoMovieFootLeg,
  IAutoMoviePinStanceTargets,
} from "@automovie/interface";

import { AutoMovieCoreBoneIndex } from "../../kinematics/skeleton/AutoMovieCoreBoneIndex";
import type { AutoMovieCoreMotionPlanting } from "../../motion/retarget/AutoMovieCoreMotionPlanting";
import type { IPinLeg } from "./IPinLeg";
import type { IStaticPinLeg } from "./IStaticPinLeg";
import { prepareContactHeight } from "./prepareContactHeight";
import { preparePinStaticStanceTargets } from "./preparePinStaticStanceTargets";
import { preparePinTimedStanceTargets } from "./preparePinTimedStanceTargets";

/** Bind leg slots and ground before receiving the clip's sample clock. */
export function preparePinLegs(
  props: Pick<
    IAutoMoviePinStanceTargets.IProps,
    "legs" | "groundAt" | "tolerance" | "support"
  >,
): (times: readonly number[]) => AutoMovieCoreMotionPlanting.PinStance {
  const legs: readonly IPinLeg[] = props.legs.map(
    ({ foot }: IAutoMovieFootLeg): IPinLeg => ({
      foot,
      index: AutoMovieCoreBoneIndex[foot],
    }),
  );
  const { groundAt, tolerance, support } = props;
  if (support !== undefined)
    return preparePinTimedStanceTargets(legs, tolerance, support);
  if (legs.length !== 0 && tolerance < 0)
    throw new Error("contact tolerance must be non-negative");
  const fixed: readonly IStaticPinLeg[] = legs.map(
    (leg: IPinLeg): IStaticPinLeg => ({
      ...leg,
      height: prepareContactHeight(leg.index, groundAt, tolerance),
    }),
  );
  return (times: readonly number[]): AutoMovieCoreMotionPlanting.PinStance =>
    preparePinStaticStanceTargets(fixed, times);
}
