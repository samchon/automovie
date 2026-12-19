import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartPressSites,
  IAutoMovieMotionHumanVariation,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { preparePressSitesSchedule } from "../../press-sites/preparePressSitesSchedule";
import type { IHumanOperationTiming } from "./IHumanOperationTiming";

/** The press instants an operation declares, relative to its own start. */
export interface IPressSitesSchedule {
  /** The whole row's seconds. */
  seconds: number;

  /** Seconds of each contact from the row's start. */
  times: readonly number[];

  /** The variation uses the pacing read. */
  uses: readonly IAutoMovieMotionHumanVariation.IUse[];
}

/**
 * Pace an operation's press contacts without an action clock.
 *
 * A row without times reaches its first target in the performer's measured
 * transport time and spaces later contacts by the typing interval, plus any
 * authored wait. A timed row measures its seconds from the row's origin; a
 * named instant other than that origin cannot be resolved before the action
 * clock exists and is refused.
 */
export function timePressSites(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  props: IAutoMovieMotionHumanPartPressSites.IProps<string>,
): IAutoMovieResult<IPressSitesSchedule, IAutoMovieMotionError, null> {
  const scheduled: ReturnType<typeof preparePressSitesSchedule> = preparePressSitesSchedule(
    context,
    axis,
    props,
    {
      frameTime: 0,
      resolveInstant(value, at): IAutoMovieResult<number, IAutoMovieMotionError, null> {
        if (typeof value === "number") return { success: true, value };
        const origin = props.time ?? props.start;
        if (typeof origin === "string" && value === origin)
          return { success: true, value: 0 };
        if ((origin === undefined || origin === "start") && value === "start")
          return { success: true, value: 0 };
        return refuseHumanMotion({
          kind: "parameter",
          performer: context.subject,
          axis: at,
          value,
          reason:
            "a named press instant cannot be timed before the action clock exists",
          fix: "give seconds, use the row's origin, or omit contact times to pace the row",
        }, context.offset);
      },
    },
  );
  if (!scheduled.success) return scheduled;
  const value: IPressSitesSchedule = {
    seconds: scheduled.value.seconds,
    times: scheduled.value.entries.map((entry) => entry.time),
    uses: scheduled.value.variations,
  };
  return { success: true, value, ...(scheduled.warnings === undefined ? {} : { warnings: scheduled.warnings }) };
}

/** Time an operation by its press contacts. */
export function timeHumanPressSites(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  props: IAutoMovieMotionHumanPartPressSites.IProps<string>,
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  const scheduled = timePressSites(context, axis, props);
  if (!scheduled.success) return scheduled;
  const events: IAutoMovieMotionEvent[] = scheduled.value.times.map(
    (time: number, i: number): IAutoMovieMotionEvent => ({
      name: `press${i + 1}`,
      time,
    }),
  );
  return {
    success: true,
    value: {
      seconds: scheduled.value.seconds,
      events,
      uses: scheduled.value.uses,
    },
  };
}
