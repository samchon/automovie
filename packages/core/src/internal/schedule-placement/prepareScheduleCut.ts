import type {
  IAutoMovieError,
  IAutoMovieIntent,
  IAutoMovieIntentTiming,
  IAutoMovieMotionEvent,
  IAutoMovieResult,
  IAutoMovieScheduleContext,
  IAutoMovieScheduleCue,
  IAutoMovieScheduleCut,
  IAutoMovieScheduleError,
} from "@automovie/interface";

import type { ISchedulePlacementWalk } from "./ISchedulePlacementWalk";
import { listScheduleAnchors } from "./listScheduleAnchors";
import { readScheduleAnchor } from "./readScheduleAnchor";
import { readScheduleInstant } from "./readScheduleInstant";
import { refuseSchedulePlacement } from "./refuseSchedulePlacement";

/**
 * Prepare an intent's cut.
 *
 * @param walk The walk.
 * @param intent The intent.
 * @returns The reader of its timing, where it starts, film seconds, and what
 *   the laws see while it is placed: the cut, or undefined when nothing cuts
 *   it.
 */
export function prepareScheduleCut(
  walk: ISchedulePlacementWalk,
  intent: IAutoMovieIntent,
): (
  timing: IAutoMovieIntentTiming,
  start: number,
  context: IAutoMovieScheduleContext,
) => IAutoMovieResult<IAutoMovieScheduleCut.ICut | undefined, IAutoMovieError.Mapper["schedule" | "motion"], null> {
  const until: IAutoMovieIntent.IUntil | undefined = intent.until;
  if (until === undefined)
    return (): IAutoMovieResult.ISuccess<undefined, IAutoMovieError.Mapper["schedule" | "motion"]> => ({
      success: true,
      value: undefined,
    });
  const who: Pick<IAutoMovieScheduleError, "subject" | "capability"> = {
    subject: intent.subject,
    capability: intent.capability,
  };
  return (
    timing: IAutoMovieIntentTiming,
    start: number,
    context: IAutoMovieScheduleContext,
  ): IAutoMovieResult<IAutoMovieScheduleCut.ICut | undefined, IAutoMovieError.Mapper["schedule" | "motion"], null> => {
    let cut: IAutoMovieScheduleCut.ICut | undefined;
    switch (until.type) {
      case "proximity": {
        const untilLaw: typeof walk.laws.until = walk.laws.until;
        if (untilLaw === undefined)
          return refuseSchedulePlacement(
            walk.site!(),
            `${intent.subject}.${intent.capability} cuts on proximity, which these laws cannot resolve`,
            { ...who, kind: "law", value: "until" },
          );
        const ratio: IAutoMovieResult<number | undefined, IAutoMovieError.Mapper["schedule" | "motion"], null> = walk.read(
          "until",
          () =>
            untilLaw.call(
              walk.laws,
              intent,
              { start, duration: timing.duration },
              context,
            ),
        );
        if (!ratio.success) return ratio;
        if (ratio.value !== undefined)
          cut = { ratio: ratio.value, time: ratio.value * timing.duration };
        break;
      }
      case "anchor-event": {
        const reading: ReturnType<typeof readScheduleAnchor> =
          readScheduleAnchor(walk, until.of);
        if (!reading.success) return reading;
        const events: readonly IAutoMovieScheduleCue[] | undefined = reading.value?.events;
        if (events === undefined)
          return refuseSchedulePlacement(
            walk.site!(),
            `Cut of ${intent.subject}.${intent.capability} waits for ${until.of}, which is not placed earlier`,
            {
              ...who,
              kind: "anchor",
              of: until.of,
              value: until.of,
              alternatives: listScheduleAnchors(walk),
            },
          );
        const instant: ReturnType<typeof readScheduleInstant> = readScheduleInstant(
          walk,
          until.of,
          events,
          until.event,
          until.index ?? 0,
          intent,
        );
        if (!instant.success) return instant;
        const time: number = instant.value - start;
        cut = {
          ratio: timing.duration === 0 ? 0 : time / timing.duration,
          time,
          event: `${until.of}.${until.event}`,
        };
        break;
      }
      case "event": {
        const event: IAutoMovieMotionEvent | undefined = timing.events?.find(
          (e: IAutoMovieMotionEvent): boolean => e.name === until.event,
        );
        if (event === undefined)
          return refuseSchedulePlacement(
            walk.site!(),
            `${intent.subject}.${intent.capability} has no event ${until.event}; its events are ${(timing.events ?? []).map((e: IAutoMovieMotionEvent): string => e.name).join(", ") || "none"}`,
            {
              ...who,
              kind: "event",
              value: until.event,
              alternatives: (timing.events ?? []).map(
                (e: IAutoMovieMotionEvent): string => e.name,
              ),
            },
          );
        cut = {
          ratio: timing.duration === 0 ? 0 : event.time / timing.duration,
          time: event.time,
          event: event.name,
        };
        break;
      }
      case "share":
        cut = { ratio: until.ratio, time: until.ratio * timing.duration };
        break;
    }
    if (
      cut !== undefined &&
      !(cut.ratio >= 0 && cut.ratio <= 1 &&
        cut.time >= 0 && cut.time <= timing.duration)
    )
      return refuseSchedulePlacement(
        walk.site!(),
        `Cut share of ${intent.subject}.${intent.capability} lies outside [0, 1]`,
        {
          ...who,
          kind: "share",
          value: cut.ratio,
          ...(until.type === "anchor-event" ? { of: until.of } : {}),
        },
      );
    return { success: true, value: cut };
  };
}
