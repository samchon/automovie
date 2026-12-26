import type { IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { runHelpers } from "../../../internal/locomotion/runHelpers";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionRun } from "../../../templates/locomotion/walking/AutoMovieMotionRun";

/** `AutoMovieMotionRun` for the person `a`, whose places count from the begin of the staging. */
export namespace runWay {
  export type IStep = AutoMovieMotionRun.IStep;
  export type IParts = runHelpers.IParts;

  export interface IRun extends Omit<AutoMovieMotionRun.IRun, "body"> {
    readonly person?: string;
  }

  interface ICalled {
    readonly id?: string;
    readonly from?: IAutoMovieInstantReference;
  }

  export function parts({ person = "a", ...run }: IRun): IParts {
    return runHelpers.parts({ ...run, body: person, stood: STAGE_START });
  }

  export function runs({ id = "goes", from = STAGE_START, person = "a", ...run }: IRun & ICalled): IAutoMovieStagingGroup {
    return AutoMovieMotionRun.run({ ...run, id, location: here(), from, body: person, stood: STAGE_START });
  }

  export function stops({ id = "goes", from = STAGE_START, person = "a", ...run }: IRun & ICalled): IAutoMovieStagingGroup {
    return AutoMovieMotionRun.runAndStop({ ...run, id, location: here(), from, body: person, stood: STAGE_START });
  }

  /** Even footfalls after some that gain speed. Each entry is the length of the step, seconds on the ground and seconds in the air. */
  export function paced(rows: readonly (readonly [length: number, stands: number, flies: number])[]): readonly [IStep, ...IStep[]] {
    const [first, ...others] = rows.map(([, stands, flies], index): IStep => ({ z: rows.slice(0, index + 1).reduce((sum, [length]) => sum + length, 0), stands, flies }));
    return [first!, ...others];
  }

  /** Seconds from the begin to the last landing, which tell how long a case has to be. */
  export function lasts({ steps, leans = 0.35 }: Pick<IRun, "steps" | "leans">): number {
    return steps.reduce((sum, { stands, flies }) => sum + stands + flies, leans);
  }

  export const { HALT } = AutoMovieMotionRun;
}
