import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { prepareTimedFall } from "../../flight/prepareTimedFall";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import type { IFittedStepBinding } from "./IFittedStepBinding";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";
import { fitMotionDuration } from "./fitMotionDuration";

/** Bind the fall outcome and its realized clock in native diagnostic order. */
export function fitMotionFall(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests["fall"],
): ReturnType<typeof compose> {
  const descent: ReturnType<typeof prepareTimedFall> = prepareTimedFall(
    context,
    request.props,
    0,
  );
  if (!descent.success) {
    if (descent.value === null)
      return withContactWarnings({ ...descent, value: null }, request.entry);
    const { part, phases }: typeof descent.value = descent.value;
    const prefix: ReturnType<typeof compose> = phases !== undefined
      ? compose(context, {
          clocks: [phases],
          parts: [{ ...descent, value: part }],
        })
      : fitMotionDuration<NonNullable<typeof descent.value>>(
          compose,
          context,
          "descent",
          descent,
          (): number =>
            Math.max(
              0,
              ...part.tracks.map((
                { end }: IAutoMovieMotionHumanPreparedTrack,
              ): number => end),
            ),
          (): IFittedStepBinding => ({ base: part }),
        );
    return withContactWarnings(prefix, request.entry);
  }
  const { measure, inflatedDuration, place }: typeof descent.value = descent.value;
  const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<"freeFall" | "deploy" | "full">> =
    prepareAuthoredHumanPhaseSequenceResult<"freeFall" | "deploy" | "full">(
      context,
      {
        phases: [
          { name: "freeFall", length: measure.open, fixed: true, event: false },
          {
            name: "deploy",
            length: request.canopy.inflation,
            fixed: true,
            event: false,
          },
          { name: "full", length: inflatedDuration, fixed: true, event: false },
        ],
      },
    );
  if (!clock.success) return withContactWarnings(clock, request.entry, descent);
  const placed: ReturnType<typeof place> = place({
    phases: clock.value,
    open: "deploy",
    end: "end",
    keys: request.keys,
  });
  return withContactWarnings(
    compose(context, {
      clocks: [clock.value],
      parts: [placed],
    }),
    request.entry,
    descent,
    clock,
  );
}
