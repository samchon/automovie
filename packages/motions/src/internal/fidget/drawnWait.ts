import type { IAutoMovieMotionHumanQuantityBetween } from "@automovie/interface";

import { AutoMovieMotionHumanVariation } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanVariation";

/**
 * Seconds between two authored bounds that the compiler draws from the performer's
 * seed, so two people with the same habit never fall into step.
 *
 * @param key What is drawn, unlike anything else drawn in the action.
 * @param range The bounds.
 * @returns The drawn seconds.
 */
export function drawnWait(
  key: string,
  { minimum, maximum }: drawnWait.IRange,
): IAutoMovieMotionHumanQuantityBetween {
  return AutoMovieMotionHumanVariation.between({
    key: `fidget.${key}`,
    minimum,
    maximum,
    source: {
      type: "derived",
      formula: "an even draw between the author's shortest and longest time",
      from: [],
    },
  });
}

/** Companion types of {@link drawnWait}. */
export namespace drawnWait {
  /** The shortest and the longest time. */
  export interface IRange {
    /**
     * Seconds, more than 0.
     *
     * @exclusiveMinimum 0
     */
    readonly minimum: number;

    /** Seconds, at least as many as the least. */
    readonly maximum: number;
  }
}
