import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

/**
 * Appends a lowering plan after a prefix plan on one clock.
 *
 * Events, contacts and reads of the lowering shift by the prefix's end.
 */
export function join(
  prefix: IAutoMovieMotionHumanActionPlan,
  lowering: IAutoMovieMotionHumanActionPlan,
): IAutoMovieMotionHumanActionPlan {
  const prefixEnd: number = prefix.end;
  const duration: number = prefixEnd + lowering.end;
  function ratio(u: number): number {
    return (prefixEnd + u * lowering.end) / duration;
  }
  function read(
    before: IAutoMovieMotionHumanActionPlan.Read,
    after: IAutoMovieMotionHumanActionPlan.Read,
  ): IAutoMovieMotionHumanActionPlan.Read {
    return (t, projection, evaluation) =>
      t < prefixEnd
        ? before(t, projection, evaluation)
        : after(t - prefixEnd, projection, evaluation);
  }
  function shift<Span extends { start: number; end: number }>(
    span: Span,
  ): Span {
    return {
      ...span,
      start: prefixEnd + span.start,
      end: prefixEnd + span.end,
    };
  }
  return {
    ...lowering,
    end: duration,
    events: [
      ...prefix.events,
      ...lowering.events.map((event) => ({
        ...event,
        time: prefixEnd + event.time,
      })),
    ],
    contacts: [
      ...prefix.contacts.map((contact) => ({
        ...contact,
        start: (contact.start * prefixEnd) / duration,
        end: (contact.end * prefixEnd) / duration,
      })),
      ...lowering.contacts.map((contact) => ({
        ...contact,
        start: ratio(contact.start),
        end: ratio(contact.end),
      })),
    ],
    ...(lowering.legsStill === undefined
      ? {}
      : { legsStill: shift(lowering.legsStill) }),
    ...(lowering.still === undefined ? {} : { still: shift(lowering.still) }),
    ...(lowering.follows === undefined
      ? {}
      : { follows: lowering.follows.map(shift) }),
    posture: read(
      prefix.posture.bind(prefix),
      lowering.posture.bind(lowering),
    ),
    preparePosture: (channels) =>
      read(
        prefix.preparePosture?.(channels) ?? prefix.posture.bind(prefix),
        lowering.preparePosture?.(channels) ?? lowering.posture.bind(lowering),
      ),
  };
}
