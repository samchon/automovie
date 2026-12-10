import type { IAutoMovieError } from "./IAutoMovieError";

/** An acting continuity finding over an observed span of the film. */
export interface IAutoMovieActingRhythmError
  extends IAutoMovieError<"rhythm", "stop-start" | "frozen-hold" | "facing-drift"> {
  /** Start and end on the film clock in seconds. */
  readonly span: readonly [number, number];
}
