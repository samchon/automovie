import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanLieDown,
} from "@automovie/interface";

import type { IBarRepetition } from "./IBarRepetition";

/** A set of one bar exercise. */
export interface IBarSet {
  /** The two hand contacts, without their window. */
  hands: readonly Omit<
    IAutoMovieMotionHumanBase.ISupportContact<string>,
    "end" | "start"
  >[];

  /** The repetition. */
  rep: IBarRepetition;

  /** Whole repetitions. */
  count: number;

  /** The hands already hold the bars as the set is entered. */
  held: boolean;

  /** The hands keep the bars at the end. */
  stay: boolean;

  /** The posture with the hands on the bars and the feet down. */
  reach: IAutoMovieMotionHumanLieDown.IPose;

  /** The event at which the hands alone bear the body. */
  off: "hang" | "support";
}
