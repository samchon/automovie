import type {
  IAutoMovieCrowdAgent,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Every admitted destination has an ordered path with a final waypoint. */
export interface IAgent extends Omit<IAutoMovieCrowdAgent, "goal"> {
  goal: readonly [IAutoMovieVector3, ...IAutoMovieVector3[]];
}
