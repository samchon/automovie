import type {
  IAutoMovieResult,
  IAutoMovieRouteError,
  IAutoMovieRoutePlan,
} from "@automovie/interface";

import { planRoute } from "../internal/route-plan/planRoute";

/** Plan ways over the ground for bodies of any shape. */
export namespace AutoMovieGeometryRoutePlan {
  /**
   * Find a way for a body from one placement to another through solids at rest.
   *
   * The body goes as it is: long, wide or tall, on one contact or on many, with
   * its own limits of turning, slope, step and gap. Along the way it keeps its
   * clearance between the searched places too, down to 1/64 of the spacing. The
   * way is short but not proven the shortest.
   *
   * What stands at the second the body leaves counts for the whole way. Over a
   * ground with one way the body goes at most a quarter turn off it.
   *
   * @param props The scene, the body, both placements and the work to spend.
   * @returns The way, or the one place that stops the body, with what it needs
   *   there and what there is. A refusal holds the way to the reachable place that
   *   is nearest to the goal, without a piece where that is the start, and null
   *   where the body cannot stand at the start.
   * @throws {RangeError} When the spacing is not positive, the body has no shape,
   *   contact or course, or a body with a radius of turning goes sideways.
   */
  export function plan(
    props: IAutoMovieRoutePlan.IProps,
  ): IAutoMovieResult<IAutoMovieRoutePlan.IRoute, IAutoMovieRouteError, IAutoMovieRoutePlan.IRoute | null> {
    return planRoute(props);
  }
}
