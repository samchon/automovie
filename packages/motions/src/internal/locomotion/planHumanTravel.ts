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
import type { IPlannedHumanRouteLeg } from "./IPlannedHumanRouteLeg";
import { placeHumanTravelLeg } from "./placeHumanTravelLeg";
import { planHumanTravelPassing as passing } from "./planHumanTravelPassing";

/**
 * Place authored travel and hold the final support only after a completed walk.
 */
export function planHumanTravel<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ITravel<Instant>,
  opening?: IPlannedHumanRouteLeg,
): IAutoMovieResult<IHumanPlan, IAutoMovieMotionError, IHumanPlan | null> {
  if (props.pass !== undefined) return passing(context, props, props.pass);
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  // The bound route was measured at the action's opening. A later departure
  // reads all target and support frames again at the actual step time.
  let walked: ReturnType<ReturnType<typeof prepareRouted>> | undefined;
  let plan: IHumanPlan;
  let complete: boolean;
  if (start === 0 && opening !== undefined) {
    plan = opening.plan;
    complete = opening.complete;
  } else {
    walked = prepareRouted(context, props)(start);
    if (!walked.success && walked.value === null) return { ...walked, value: null };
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
      errors: walked?.success === false
        ? [...walked.errors, ...timing.errors]
        : timing.errors,
      ...(walked?.warnings === undefined ? {} : { warnings: walked.warnings }),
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
  if (walked === undefined) return placed;
  const warnings: readonly IAutoMovieMotionError[] = [
    ...(walked.warnings ?? []),
    ...(placed.warnings ?? []),
  ];
  const notes: Pick<IAutoMovieResult<unknown, IAutoMovieMotionError>, "warnings"> = warnings.length === 0
    ? {}
    : { warnings };
  if (walked.success) return { ...placed, ...notes };
  return {
    ...walked,
    value: placed.value,
    errors: placed.success
      ? walked.errors
      : [...walked.errors, ...placed.errors],
    ...notes,
  };
}
