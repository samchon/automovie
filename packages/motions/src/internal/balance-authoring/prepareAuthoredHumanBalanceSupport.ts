import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IAuthoredHumanBalanceRead } from "./IAuthoredHumanBalanceRead";
import { prepareAuthoredHumanBalanceRead } from "./prepareAuthoredHumanBalanceRead";

/**
 * Read the hull of bearing sole contacts.
 *
 * The support area follows Hof, Gazendam and Sinke (2005).
 * Andrew's monotone chain forms the convex hull.
 */
export function prepareAuthoredHumanBalanceSupport(
  context: IAutoMovieMotionHumanActionContext,
): (
  props: IAutoMovieMotionHumanBalance.ISupportProps,
) => IAutoMovieMotionHumanBalance.IPolygon {
  const read: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAuthoredHumanBalanceRead =
    prepareAuthoredHumanBalanceRead(context);
  return (
    props: IAutoMovieMotionHumanBalance.ISupportProps,
  ): IAutoMovieMotionHumanBalance.IPolygon => ({
    points: read(props.posture).hull,
  });
}
