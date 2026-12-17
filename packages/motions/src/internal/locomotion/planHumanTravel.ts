import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { prepareRoutedHumanTravel as prepareRouted } from "../gait-admission/prepareRoutedHumanTravel";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { PHASE_END_HINT } from "../phase-clock/PHASE_END_HINT";
import type { IHumanTravelOpening } from "./IHumanTravelOpening";
import { newTravelFindings } from "./newTravelFindings";
import { placeHumanTravelLeg } from "./placeHumanTravelLeg";
import { planHumanTravelPassing as passing } from "./planHumanTravelPassing";

/**
 * Place authored travel and hold the final support only after a completed walk.
 */
export function planHumanTravel<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ITravel<Instant>,
  opening?: IHumanTravelOpening,
): IAutoMovieResult<IHumanPlan, IAutoMovieMotionError, IHumanPlan | null> {
  if (props.pass !== undefined) return passing(context, props, props.pass);
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  // The bound route was measured at the action's opening. A later departure
  // reads all target and support frames again at the actual step time.
  const prior: IHumanTravelOpening | undefined = start === 0
    ? opening
    : undefined;
  let errors: readonly IAutoMovieMotionError[] | undefined;
  let warnings: readonly IAutoMovieMotionError[] | undefined;
  let plan: IHumanPlan;
  let complete: boolean;
  if (prior?.fixed !== undefined) {
    plan = prior.fixed.plan;
    complete = prior.fixed.complete;
  } else {
    const walked: ReturnType<ReturnType<typeof prepareRouted>> = prepareRouted(context, props)(
      start,
    );
    if (walked.warnings?.length)
      warnings = newTravelFindings(walked.warnings, prior?.measured.warnings);
    if (!walked.success) {
      errors =
        newTravelFindings(walked.errors, prior?.measured.success === false ? prior.measured.errors : undefined);
      if (walked.value === null)
        return { success: false, value: null, errors, ...(warnings?.length && { warnings }) };
    }
    plan = walked.value!;
    complete = walked.success;
  }
  const seconds: number = plan.end;
  if (end - start < seconds - 1e-9) {
    const timing: IAutoMovieResult.IFailure<null, IAutoMovieMotionError> = humanValidationFailure(context, [{
      kind: "parameter",
      axis: "from",
      value: props.start,
      feasible:
        end - seconds >= 0
          ? { kind: "range", minimum: 0, maximum: end - seconds, unit: "s" }
          : null,
      reason: `the route takes ${seconds.toFixed(3)} s, but "${String(props.end)}" falls ${(end - start).toFixed(3)} s after "${String(props.start)}"`,
      fix: end === start ? PHASE_END_HINT : "open the travel earlier, or size its phase by AutoMovieMotionHumanBase.route",
    }], start, context.entry.posture.root);
    return {
      ...timing,
      errors: errors?.length ? [...errors, ...timing.errors] : timing.errors,
      ...(warnings?.length && { warnings }),
    };
  }
  const placed: ReturnType<typeof placeHumanTravelLeg> = placeHumanTravelLeg(
    context,
    plan,
    start,
    props.phases.end,
    complete,
  );
  // Measurement retains the opening leg's findings, including a refusal
  // with a playable prefix. Report only findings introduced by placement.
  const result: typeof placed = warnings?.length
    ? { ...placed, warnings: [...warnings, ...(placed.warnings ?? [])] }
    : placed;
  if (!errors?.length) return result;
  return {
    ...result,
    success: false,
    errors: placed.success ? errors : [...errors, ...placed.errors],
  };
}
