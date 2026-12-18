import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";

/**
 * Read the second an author's bound of a balance falls at.
 *
 * A bound that names another action or cue is resolved by the performance. One
 * that names none reads this action's own clock.
 *
 * @param context The performer, with the reader of earlier actions and cues.
 * @param phases The action's clock.
 * @param bound The event, its occurrence and the seconds added to it.
 * @param path The bound's address, for the findings.
 * @returns Seconds since the action's start, or a finding for a bound no clock
 *   can read.
 */
export function readBalanceBound<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  bound: IAutoMovieMotionHumanBalance.IBound,
  path: string,
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  const { of, event, index = 0, offset = 0 }: typeof bound = bound;
  if (!Number.isInteger(index) || index < 0)
    return refuse("index", index, "an occurrence is counted from zero", "name a nonnegative integer occurrence");
  if (!Number.isFinite(offset))
    return refuse("offset", offset, "the delay is no number of seconds", "give finite seconds");
  if (of !== undefined) {
    if (context.time === undefined)
      return refuse("of", of, "no performance is there to read another action's clock", "name an event of this action, or place the action in a performance");
    const resolved: ReturnType<typeof context.time> = context.time({
      of,
      event,
      index,
      offset,
    });
    return resolved.success
      ? { ...resolved, value: resolved.value - context.offset }
      : resolved;
  }
  if (index === 0 && event === "start") return { success: true, value: offset };
  if (index === 0 && event === "end")
    return { success: true, value: phases.end + offset };
  const found: IAutoMovieMotionEvent | undefined = phases
    .events()
    .filter(({ name }: IAutoMovieMotionEvent): boolean => name === event)[index];
  return found === undefined
    ? refuse("event", event, "the action has no such event", "name an event and an occurrence of the action")
    : { success: true, value: found.time + offset };

  function refuse(
    field: keyof IAutoMovieMotionHumanBalance.IBound,
    value: unknown,
    reason: string,
    fix: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
    return refuseHumanMotion(
      { kind: "parameter", axis: `${path}.${field}`, value, reason, fix },
      context.offset,
    );
  }
}
