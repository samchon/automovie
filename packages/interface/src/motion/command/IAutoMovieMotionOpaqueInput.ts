import type { IAutoMovieMotionOccurrence } from "./IAutoMovieMotionOccurrence";

/** A live observation at a reached command. */
export interface IAutoMovieMotionOpaqueInput {
  /** The input category. */
  readonly type: "opaque";

  /** Name in the binding environment. */
  readonly name: string;

  /** Observe an external scalar once, preserving order and exceptions. */
  readonly read: (occurrence: IAutoMovieMotionOccurrence) => number;
}
