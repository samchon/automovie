import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import type { IAuthoredHumanBalanceRead } from "./IAuthoredHumanBalanceRead";
import { prepareAuthoredHumanBalanceRead } from "./prepareAuthoredHumanBalanceRead";

/**
 * The ground area a posture stands on: the convex hull of the soles that
 * bear, seen from above.
 *
 * Use it when only the support matters (to draw it, or to test a point you
 * already hold). For the support with the centre and the margin in one
 * reading, use `prepareMeasure`.
 *
 * A sole point bears when it lies within 6 mm of its foot's lowest point,
 * so a raised heel
 * moves the support onto the forefoot. The hull's corners run
 * counter-clockwise seen from above, each at the height of the sole point it
 * came from. Skill and seed change nothing here.
 *
 * Refusals: none.
 *
 * Source: the base of support as the convex hull of the contact area (Hof,
 * Gazendam and Sinke 2005); Andrew's monotone chain for the hull.
 *
 * @param context The occurrence's context; its body sets the soles.
 * @returns The reader, of a posture: the support polygon, world metres.
 */
export function prepareAuthoredHumanBalanceSupport(
  context: IAutoMovieMotionHumanActionContext,
): (
  props: IAutoMovieMotionHumanBalance.ISupportProps,
) => IAutoMovieMotionHumanBalance.IPolygon {
  const read: (posture: IAutoMovieMotionHumanPosture) => IAuthoredHumanBalanceRead =
    prepareAuthoredHumanBalanceRead(context);
  return (
    props: IAutoMovieMotionHumanBalance.ISupportProps,
  ): IAutoMovieMotionHumanBalance.IPolygon => ({
    points: read(props.posture).hull,
  });
}
