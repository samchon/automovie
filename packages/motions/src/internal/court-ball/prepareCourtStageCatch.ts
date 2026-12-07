import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
} from "../../authoring/AutoMovieMotionHumanAuthoring";
import {
  AutoMovieMotionHumanIntercept,
} from "../../authoring/AutoMovieMotionHumanIntercept";
import type {
  AutoMovieMotionHumanCourt,
} from "../../sport/AutoMovieMotionHumanCourt";
import { CATCH_ACCEPTS } from "./prepare-court-stage-catch/CATCH_ACCEPTS";
import { CATCH_INTERRUPTS } from "./prepare-court-stage-catch/CATCH_INTERRUPTS";
import {
  PAIRED_CATCH_INTERRUPTS,
} from "./prepare-court-stage-catch/PAIRED_CATCH_INTERRUPTS";

/** Prepare the launch reception with the requested hand or both palms. */
export function prepareCourtStageCatch(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCourt.IStageCatch>,
): IAutoMovieMotionHumanPrepared {
  if (context.params.hands !== undefined) {
    const { phases, base, part }: IAutoMovieMotionHumanIntercept.IPreparedPaired =
      AutoMovieMotionHumanIntercept.preparePaired(context, context.params);
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [part],
      decisive: "contact",
      family: "catchObject",
      interrupts: PAIRED_CATCH_INTERRUPTS,
      accepts: CATCH_ACCEPTS,
      ...(context.carrier === undefined ? {} : { overlay: true }),
    });
  }
  const { phases, base, part }: IAutoMovieMotionHumanIntercept.IPreparedSingle =
    AutoMovieMotionHumanIntercept.prepareSingle(context, {
      ...context.params,
      anticipation: 0.1,
      recovery: 1.15,
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [part],
    decisive: "contact",
    family: "catchObject",
    interrupts: CATCH_INTERRUPTS,
    accepts: CATCH_ACCEPTS,
    ...(context.carrier === undefined ? {} : { overlay: true }),
  });
}
