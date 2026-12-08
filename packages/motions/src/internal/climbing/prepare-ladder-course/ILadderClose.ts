import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * One hand's grasp of the ladder between the instant it holds and the instant
 * it lets go.
 */
export interface ILadderClose {
  /** The hand. */
  side: AutoMovieHumanSide;

  /** The ladder's affordance the hand closes on: a rung or a rail. */
  site: string;

  /** The instant the hand holds. */
  start: string;

  /** The instant it lets go; held to the action's end when absent. */
  end?: string;
}
