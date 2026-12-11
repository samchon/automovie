import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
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
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  if (context.params.hands !== undefined) {
    const prepared = AutoMovieMotionHumanIntercept.preparePaired(context, context.params);
    if (prepared.value === null) return { ...prepared, value: null };
    const { phases, base } = prepared.value;
    const value: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: prepared.success ? [prepared.value.part] : [],
      family: "catchObject",
      ...(prepared.success ? {
        decisive: "contact",
        interrupts: PAIRED_CATCH_INTERRUPTS,
        accepts: CATCH_ACCEPTS,
      } : {}),
      ...(context.carrier === undefined ? {} : { overlay: true }),
    });
    return { ...prepared, value };
  }
  const prepared = AutoMovieMotionHumanIntercept.prepareSingle(context, {
      ...context.params,
      anticipation: 0.1,
      recovery: 1.15,
    });
  if (!prepared.success) return prepared;
  const { phases, base, part }: IAutoMovieMotionHumanIntercept.IPreparedSingle = prepared.value;
  const value: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [part],
    decisive: "contact",
    family: "catchObject",
    interrupts: CATCH_INTERRUPTS,
    accepts: CATCH_ACCEPTS,
    ...(context.carrier === undefined ? {} : { overlay: true }),
  });
  return { ...prepared, value };
}
