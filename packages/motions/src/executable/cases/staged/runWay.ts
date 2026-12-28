import type { IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { runHelpers } from "../../../internal/locomotion/runHelpers";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionRun } from "../../../templates/locomotion/walking/AutoMovieMotionRun";

/** `AutoMovieMotionRun` for the person `a`, whose places count from the begin of the staging. */
export namespace runWay {
  /** A footfall in plain seconds, which tell how long a case has to be. */
  export interface IStep extends AutoMovieMotionRun.IStep {
    readonly stands: number;
    readonly flies: number;
  }
  export type IParts = runHelpers.IParts;

  /** A run in `AutoMovieMotionRun.FORM`, with the right foot first, but for what it states. */
  export interface IRun extends Omit<AutoMovieMotionRun.IRun, "body" | "first" | "steps" | keyof AutoMovieMotionRun.IForm>, Partial<Pick<AutoMovieMotionRun.IRun, "first" | keyof AutoMovieMotionRun.IForm>> {
    readonly steps: readonly [IStep, ...IStep[]];
    readonly leans?: number;
    readonly person?: string;
  }

  interface ICalled {
    readonly id?: string;
    readonly from?: IAutoMovieInstantReference;
  }

  export function parts({ person = "a", ...run }: IRun): IParts {
    return runHelpers.parts({ ...STATED, ...run, body: person, stood: STAGE_START });
  }

  export function runs({ id = "goes", from = STAGE_START, person = "a", ...run }: IRun & ICalled): IAutoMovieStagingGroup {
    return AutoMovieMotionRun.run({ ...STATED, ...run, id, location: here(), from, body: person, stood: STAGE_START });
  }

  export function stops({ id = "goes", from = STAGE_START, person = "a", ...run }: IRun & ICalled): IAutoMovieStagingGroup {
    return AutoMovieMotionRun.runAndStop({ ...STATED, ...run, halt: AutoMovieMotionRun.HALT, id, location: here(), from, body: person, stood: STAGE_START });
  }

  /** Seconds from the begin to the last landing, which tell how long a case has to be. */
  export function lasts({ steps, leans = AutoMovieMotionRun.FORM.leans }: Pick<IRun, "steps" | "leans">): number {
    return steps.reduce((sum, { stands, flies }) => sum + stands + flies, leans);
  }

  /** Seconds of the stop behind it. */
  export const HALT: number = 1;
}

const STATED = { ...AutoMovieMotionRun.FORM, first: "right" } as const;
