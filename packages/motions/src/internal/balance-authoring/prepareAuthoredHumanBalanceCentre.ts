import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IAuthoredHumanBalanceRead } from "./IAuthoredHumanBalanceRead";
import { centreAuthoredHumanBalance } from "./centreAuthoredHumanBalance";
import { prepareAuthoredHumanBalanceRead } from "./prepareAuthoredHumanBalanceRead";

/**
 * Read the centre of mass and extrapolated centre `x + v / omega`.
 *
 * The extrapolation follows Hof, Gazendam and Sinke (2005), with the
 * inverted pendulum from Kajita et al. (2001).
 */
export function prepareAuthoredHumanBalanceCentre(
  context: IAutoMovieMotionHumanActionContext,
): (
  props: IAutoMovieMotionHumanBalance.ICentre,
) => IAutoMovieMotionHumanBalance.ICentred {
  const read: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAuthoredHumanBalanceRead =
    prepareAuthoredHumanBalanceRead(context);
  return (
    props: IAutoMovieMotionHumanBalance.ICentre,
  ): IAutoMovieMotionHumanBalance.ICentred =>
    centreAuthoredHumanBalance(read(props.posture), props.velocity);
}
