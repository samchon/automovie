import type { IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { limbsOf } from "../../../internal/whole-body/limbsOf";
import type { sized } from "../../../internal/whole-body/sized";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { walkSteps } from "../../../internal/test/walkSteps";
import { AutoMovieMotionWalk } from "../../../templates/locomotion/walking/AutoMovieMotionWalk";
import { GROUND_TOP } from "./GROUND_TOP";
import { inTurn } from "./inTurn";

/** `AutoMovieMotionWalk.onMarks` for the person `a`, who has stood since the begin of the staging and whose feet take turns. */
export function stepsTo({ steps, ...way }: stepsTo.IWay): IAutoMovieStagingGroup {
  return stepsTo.released({ ...way, ...inTurn(steps) });
}
export namespace stepsTo {
  /** The same for feet in any order, whose author states when each one leaves. */
  export function released({ steps, ground = GROUND_TOP, ...way }: IReleasedWay): IAutoMovieStagingGroup {
    const defaultLift = limbsOf("a").leg(0.055);
    const [first, ...rest] = steps.map(({ lift = defaultLift, leans = 0.5, ...step }): AutoMovieMotionWalk.IMark => ({ ...step, lift, leans }));
    return AutoMovieMotionWalk.onMarks({
      ...way, marks: [first!, ...rest], shared: walkSteps.SHARED, loads: walkSteps.LOAD, ground, location: here(), body: "a", stood: STAGE_START,
    });
  }

  /** A way whose releases its author states. */
  export interface IReleasedWay extends Omit<IWay, "steps">, inTurn.IReleased<IStep> {}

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

    /** Where each sole is at the begin, on something that moves. Where it was in the world when absent. */
    readonly rests?: AutoMovieMotionWalk.IMarks["rests"];
  }
  /** A step, 0.055 of a leg high with the hips half way between both feet at its landing, but for what it states. */
  export type IStep = Omit<AutoMovieMotionWalk.IMark, "until" | "lift" | "leans" | "waits"> & { readonly lift?: sized.ILength; readonly leans?: number; readonly waits?: number };

  /** Seconds from the begin to the last landing. */
  export function lasts({ steps, seconds }: Pick<IWay, "steps" | "seconds">): number {
    const { LOAD, SHARED } = walkSteps;
    return steps.reduce((sum, { waits }, index) => sum + (waits ?? (index === 0 ? LOAD : SHARED * seconds)) + (1 - SHARED) * seconds, 0);
  }
}
