import type { IAutoMovieMotionHumanQuantityBetween } from "@automovie/interface";

import { AutoMovieMotionHumanVariation } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanVariation";

/**
 * A wait between two authored bounds that the compiler draws from the performer's
 * seed, so two people with the same habit never fall into step.
 */
export function drawnWait(name: string, { minimum, maximum }: drawnWait.IRange): IAutoMovieMotionHumanQuantityBetween {
  return AutoMovieMotionHumanVariation.between({
    key: `fidget.${name}`, minimum, maximum,
    source: { type: "provisional", missing: "how long people at rest wait between two habitual movements" },
  });
}

/** Companion types of {@link drawnWait}. */
export namespace drawnWait {
  /** The shortest and the longest wait. */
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
