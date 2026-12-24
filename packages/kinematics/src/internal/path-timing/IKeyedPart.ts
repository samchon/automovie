import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";

/** The way between two stated seconds, divided where it rests. */
export interface IKeyedPart {
  /** Rests between both places, in order. */
  readonly rests: readonly AutoMovieKinematicsPathTiming.IRest[];

  /** Seconds that it stands, with the pause at its begin. */
  readonly waits: number;

  /** Change of the parameter up to each rest and up to the end. */
  readonly ways: readonly number[];

  /** Share of the moving time that each of them takes. */
  readonly shares: readonly number[];
}
