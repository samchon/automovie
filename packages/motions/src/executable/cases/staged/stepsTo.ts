import type { AutoMovieHumanSide, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { onPart } from "../../../internal/statement/onPart";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionWalk } from "../../../templates/locomotion/walking/AutoMovieMotionWalk";

/** `AutoMovieMotionWalk.onMarks` for the person `a`, who has stood since the begin of the staging. */
export function stepsTo({ steps, ground = onPart("ground", "top"), ...way }: stepsTo.IWay): IAutoMovieStagingGroup {
  return AutoMovieMotionWalk.onMarks({ ...way, marks: steps, ground, location: here(), body: "a", stood: STAGE_START });
}
export namespace stepsTo {
  /** A way over places. */
  export interface IWay {
    /** Id of the act. */
    readonly id: string;

    /** When the weight begins to leave the first foot. */
    readonly from: IAutoMovieInstantReference;

    /**
     * The steps in order.
     *
     * @minItems 1
     */
    readonly steps: readonly [IStep, ...IStep[]];

    /** Seconds from one landing to the next, where no step waits. */
    readonly seconds: number;

    /** What bears both feet at the begin. The ground when absent. */
    readonly ground?: IAutoMovieFrameReference;

    /** Where a sole is at the begin, on something that moves. Where it was in the world when absent. */
    readonly rests?: (side: AutoMovieHumanSide) => IAutoMovieFrameReference;
  }
  export type IStep = AutoMovieMotionWalk.IMark;

  /** Seconds from the begin to a landing, the last one when no number is stated. */
  export function lasts({ steps, seconds }: Pick<IWay, "steps" | "seconds">, count?: number): number {
    return AutoMovieMotionWalk.marksLast({ marks: steps, seconds }, count);
  }
}
