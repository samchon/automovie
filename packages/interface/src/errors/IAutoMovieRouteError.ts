import type { IAutoMovieRoutePlan } from "../environment/IAutoMovieRoutePlan";
import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/**
 * Why a body finds no route: one placement, what the body needs there and what
 * there is.
 *
 * - `start`, `goal`: the body cannot stand where it starts or arrives.
 * - `blocked`: no route of the searched spacing exists. The placement is the
 *   narrowest one of the way that would need the least change.
 * - `unfinished`: the search reached its greatest number of placements, so a route
 *   may exist. The placement is the one nearest to the goal.
 *
 * A failed plan still holds the part of the way that can be gone.
 */
export interface IAutoMovieRouteError extends IAutoMovieErrorBase<
  "route",
  "start" | "goal" | "blocked" | "unfinished"
> {
  /** The placement that fails. */
  readonly place: IAutoMovieRoutePlan.IPlace;

  /**
   * What the body misses there. Null for an unfinished search, and for a blocked
   * way whose narrowest place was not found within the greatest number of
   * placements.
   */
  readonly limit: IAutoMovieRoutePlan.ILimit | null;

  /**
   * What was found there: metres of room, rise or missing ground, metres of rise for
   * each metre of a slope, or the degrees between the body's way and the one way of a
   * ground. Null where no ground follows at all, and where
   * `limit` is null.
   */
  readonly measured: number | null;

  /**
   * What the body needs or takes at most, in the unit of `measured`: the room it
   * takes up with its clearance, or its greatest slope, step, gap or angle. It is the
   * greatest number of placements where `limit` is null.
   */
  readonly bound: number;

  /** The solid that stands in the way, by its id in the scene; else null. */
  readonly solid: string | null;
}
