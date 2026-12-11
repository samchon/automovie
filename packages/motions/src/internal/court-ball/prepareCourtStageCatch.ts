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
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import {
  PAIRED_CATCH_INTERRUPTS,
} from "./prepare-court-stage-catch/PAIRED_CATCH_INTERRUPTS";

/** Prepare the launch reception with the requested hand or both palms. */
export function prepareCourtStageCatch(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCourt.IStageCatch>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const params: AutoMovieMotionHumanCourt.IStageCatch = context.params;
  if (params.hands !== undefined) {
    const received: ReturnType<typeof readHumanValidation<ReturnType<typeof AutoMovieMotionHumanIntercept.preparePaired>>> =
      readHumanValidation(context, () => AutoMovieMotionHumanIntercept.preparePaired(context, params));
    if (!received.success) return received;
    const prepared: typeof received.value = received.value;
    if (prepared.value === null) return { ...prepared, value: null };
    const { phases, base }: NonNullable<typeof prepared.value> = prepared.value;
    const composed: ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> = AutoMovieMotionHumanAuthoring.prepareResult(context, {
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
    const warnings: IAutoMovieMotionError[] = [...(prepared.warnings ?? []), ...(composed.warnings ?? [])];
    const notices: Pick<typeof composed, "warnings"> = warnings.length === 0 ? {} : { warnings };
    if (prepared.success) return { ...composed, ...notices };
    return {
      ...prepared,
      value: composed.value,
      errors: composed.success ? prepared.errors : [...prepared.errors, ...composed.errors],
      ...notices,
    };
  }
  const received: ReturnType<typeof readHumanValidation<ReturnType<typeof AutoMovieMotionHumanIntercept.prepareSingle>>> =
    readHumanValidation(context, () => AutoMovieMotionHumanIntercept.prepareSingle(context, {
      ...params,
      anticipation: 0.1,
      recovery: 1.15,
    }));
  if (!received.success) return received;
  const prepared: typeof received.value = received.value;
  if (!prepared.success) return prepared;
  const { phases, base, part }: IAutoMovieMotionHumanIntercept.IPreparedSingle = prepared.value;
  const composed: ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> = AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base,
    parts: [part],
    decisive: "contact",
    family: "catchObject",
    interrupts: CATCH_INTERRUPTS,
    accepts: CATCH_ACCEPTS,
    ...(context.carrier === undefined ? {} : { overlay: true }),
  });
  const warnings: IAutoMovieMotionError[] = [...(prepared.warnings ?? []), ...(composed.warnings ?? [])];
  return warnings.length === 0 ? composed : { ...composed, warnings };
}
