import type {
  IAutoMovieFootLeg,
  IAutoMoviePinStanceTargets,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../../kinematics/AutoMovieEngineBoneIndex";
import type { AutoMovieEngineMotionPlanting } from "../../motion/AutoMovieEngineMotionPlanting";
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
): (times: readonly number[]) => AutoMovieEngineMotionPlanting.PinStance {
  const legs: readonly IPinLeg[] = props.legs.map(
    ({ foot }: IAutoMovieFootLeg): IPinLeg => ({
      foot,
      index: AutoMovieEngineBoneIndex[foot],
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
  return (times: readonly number[]): AutoMovieEngineMotionPlanting.PinStance =>
    preparePinStaticStanceTargets(fixed, times);
}
