import type { IAutoMovieMotionOccurrence } from "./IAutoMovieMotionOccurrence";

/** An event at the requested film instant. */
export interface IAutoMovieMotionEmitOutput {
  /** The event result. */
  readonly type: "emit";

  /** Authoring and iteration address. */
  readonly occurrence: IAutoMovieMotionOccurrence;

  /** Event name. */
  readonly name: string;

  /** Film instant in seconds. */
  readonly time: number;
}
