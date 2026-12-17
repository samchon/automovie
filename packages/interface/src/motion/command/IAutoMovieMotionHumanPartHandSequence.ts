import type { IAutoMovieMotionHumanHand } from "../human/hand/IAutoMovieMotionHumanHand";

/** An ordered sequence of finger poses on the enclosing clock. */
export interface IAutoMovieMotionHumanPartHandSequence<
  Instant extends string = string,
> {
  /** Prepare the finger poses as a single part. */
  readonly type: "handSequence";

  /** Key instants refer to the enclosing composition. */
  readonly props: Omit<IAutoMovieMotionHumanHand.ISequence<Instant>, "phases" | "keys"> & {
    /** Ordered poses. An empty list is valid only for a live input with skipEmpty. */
    readonly keys: readonly IAutoMovieMotionHumanHand.ISequenceKey<Instant>[];
  };
}
