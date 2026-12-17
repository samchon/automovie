import { AutoMovieCoreKinematics } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanBalanceReadingProjected } from "../balance-reading/humanBalanceReadingProjected";
import { prepareHumanBalanceReadingHeading } from "../balance-reading/prepareHumanBalanceReadingHeading";
import type { IAuthoredHumanBalanceRead } from "./IAuthoredHumanBalanceRead";
import { centreAuthoredHumanBalance } from "./centreAuthoredHumanBalance";
import { prepareAuthoredHumanBalanceRead } from "./prepareAuthoredHumanBalanceRead";
import { shiftHumanBalanceRead } from "./shiftHumanBalanceRead";

/**
 * Read centre, support and signed stability margin together.
 *
 * The stability margin follows Hof, Gazendam and Sinke (2005).
 */
export function prepareAuthoredHumanBalanceMeasure(
  context: IAutoMovieMotionHumanActionContext,
): (
  props: IAutoMovieMotionHumanBalance.IMeasure,
) => IAutoMovieMotionHumanBalance.IMeasured {
  const read: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAuthoredHumanBalanceRead =
    prepareAuthoredHumanBalanceRead(context);
  const heading = prepareHumanBalanceReadingHeading();
  return (
    props: IAutoMovieMotionHumanBalance.IMeasure,
  ): IAutoMovieMotionHumanBalance.IMeasured => {
    const reading: IAuthoredHumanBalanceRead = shiftHumanBalanceRead(
      read(props.posture),
      props.shift,
    );
    const weighed: IAutoMovieMotionHumanBalance.ICentred = centreAuthoredHumanBalance(
      reading,
      props.velocity,
    );
    return {
      ...weighed,
      support: { points: reading.hull },
      margin: AutoMovieCoreKinematics.prepareResolveAutoMovieCenterOfMassMargin(
        reading.hull,
      )(weighed.extrapolated),
      offset: humanBalanceReadingProjected(
        reading.placed,
        heading(props.posture.yaw),
      ),
    };
  };
}
