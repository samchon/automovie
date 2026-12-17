import type {
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import type {
  AutoMovieMotionHumanCourt,
} from "../../templates/activity/sport/AutoMovieMotionHumanCourt";
import { compileCourtCatch } from "./compileCourtCatch";
import { CATCH_ACCEPTS } from "./prepare-court-stage-catch/CATCH_ACCEPTS";
import { CATCH_INTERRUPTS } from "./prepare-court-stage-catch/CATCH_INTERRUPTS";
import {
  PAIRED_CATCH_INTERRUPTS,
} from "./prepare-court-stage-catch/PAIRED_CATCH_INTERRUPTS";

/** Prepare the launch reception with the requested hand or both palms. */
export function prepareCourtStageCatch(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCourt.IStageCatch>,
): ReturnType<typeof compileCourtCatch> {
  const params: AutoMovieMotionHumanCourt.IStageCatch = context.params;
  return compileCourtCatch(
    context,
    params.hands !== undefined
      ? {
          type: "paired",
          props: params,
          interrupts: PAIRED_CATCH_INTERRUPTS,
          accepts: CATCH_ACCEPTS,
        }
      : {
          type: "single",
          props: { ...params, anticipation: 0.1, recovery: 1.15 },
          interrupts: CATCH_INTERRUPTS,
          accepts: CATCH_ACCEPTS,
        },
    {},
  );
}
