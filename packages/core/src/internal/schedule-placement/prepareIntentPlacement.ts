import type {
  IAutoMovieError,
  IAutoMovieIntent,
  IAutoMovieIntentTiming,
  IAutoMovieMotionEvent,
  IAutoMovieResult,
  IAutoMovieScheduleContext,
  IAutoMovieScheduleCue,
  IAutoMovieScheduleCut,
  IAutoMovieScheduleEntry,
  IAutoMovieScheduleError,
  IAutoMovieScheduleLaws,
} from "@automovie/interface";

import type { ISchedulePlacementWalk } from "./ISchedulePlacementWalk";
import { PLACED_SCHEDULE_ANCHORS } from "./PLACED_SCHEDULE_ANCHORS";
import { findScheduleAnchor } from "./findScheduleAnchor";
import { findScheduleTrack } from "./findScheduleTrack";
import { listScheduleAnchors } from "./listScheduleAnchors";
import { prepareScheduleCut } from "./prepareScheduleCut";
import { refuseSchedulePlacement } from "./refuseSchedulePlacement";

/**
 * Prepare to place one intent: its timing, its cut, its entry with the outcome and the
 * state the laws read of it, and its anchor. The entry's contact is the
 * timing's contact event placed as every event is, `start + event.time`,
 * kept when the event occurs at or before the cut.
 *
 * @param walk The walk.
 * @param intent The intent.
 * @param reserveIndex The index allocator shared by a reentrant walk.
 * @returns The placement at where it starts, film seconds: where it ends, film
 *   seconds. It writes what it places on the walk.
 */
export function prepareIntentPlacement(
  walk: ISchedulePlacementWalk,
  intent: IAutoMovieIntent,
  reserveIndex: () => number,
): (
  start: number,
) => IAutoMovieResult<number, IAutoMovieError.Mapper["schedule" | "motion"], null> {
  const who: Pick<IAutoMovieScheduleError, "subject" | "capability"> =
    {
      subject: intent.subject,
      capability: intent.capability,
    };
  const cutOf: ReturnType<typeof prepareScheduleCut> =
    prepareScheduleCut(walk, intent);
  function checkAvailableAnchor(): IAutoMovieResult.IFailure<null, IAutoMovieScheduleError> | undefined {
    if (
      intent.anchor === undefined ||
      (findScheduleAnchor(walk, intent.anchor) === undefined &&
        findScheduleTrack(walk, intent.anchor) === undefined)
    )
      return;
    return refuseSchedulePlacement(
      walk.site!(),
      `Duplicate composition anchor ${intent.anchor}`,
      {
        ...who,
        kind: "duplicate",
        of: intent.anchor,
        value: intent.anchor,
        alternatives: listScheduleAnchors(walk),
      },
    );
  }
  return (
    start: number,
  ): IAutoMovieResult<number, IAutoMovieError.Mapper["schedule" | "motion"], null> => {
    const occupied: ReturnType<typeof checkAvailableAnchor> = checkAvailableAnchor();
    if (occupied !== undefined) return occupied;
    let checked: ReturnType<typeof cutOf> | undefined;
    let reserved: number | undefined;
    function reserveEntry(): number {
      return (reserved ??= reserveIndex());
    }
    const context: IAutoMovieScheduleContext = {
      reserveEntry,
      start,
      entries: walk.entries,
      ...(intent.until === undefined || intent.until.type === "proximity"
        ? {}
        : {
            checkCut: (
              timing: IAutoMovieIntentTiming,
            ): IAutoMovieResult<number, IAutoMovieError.Mapper["schedule" | "motion"], null> => {
              checked = cutOf(timing, start, context);
              return checked.success
                ? { success: true, value: checked.value?.time ?? timing.duration }
                : checked;
            },
          }),
      ...(walk.demand === undefined ? {} : { demand: walk.demand }),
      ...(walk.horizon === undefined ? {} : { horizon: walk.horizon }),
      ...(walk.meeting === undefined ? {} : { meeting: walk.meeting }),
      ...(walk.demandAnchor === undefined
        ? {}
        : { demandAnchor: walk.demandAnchor }),
    };
    const timed: IAutoMovieResult<
      ReturnType<IAutoMovieScheduleLaws["timing"]>,
      IAutoMovieError.Mapper["schedule" | "motion"],
      null
    > = walk.read("timing", () => walk.laws.timing(intent, context));
    if (!timed.success) return timed;
    const prepared: ReturnType<IAutoMovieScheduleLaws["timing"]> = timed.value;
    if (prepared.warnings !== undefined)
      walk.warnings.push(...prepared.warnings);
    if (!prepared.success && prepared.errors.length !== 0) {
      walk.errors.push(...prepared.errors);
      if (prepared.value === null || prepared.value.duration < 0)
        return { success: true, value: start };
      const end: number = start + prepared.value.duration;
      walk.previewEnd = Math.max(walk.previewEnd, end);
      return { success: true, value: end };
    }
    if (prepared.value === null) return { success: true, value: start };
    const checkedCut: ReturnType<typeof cutOf> | undefined = checked;
    if (checkedCut?.success === false) return checkedCut;
    const timing: IAutoMovieIntentTiming = prepared.value;
    if (timing.duration < 0)
      return refuseSchedulePlacement(
        walk.site!(),
        `Invalid duration of ${intent.subject}.${intent.capability}`,
        { ...who, kind: "timing", value: timing.duration },
      );
    // The contact is one of the timing's events, placed where that event is.
    const contact: IAutoMovieMotionEvent | undefined =
      timing.contact === undefined
        ? undefined
        : timing.events?.find(
            (e: IAutoMovieMotionEvent): boolean => e.name === timing.contact,
          );
    if (timing.contact !== undefined && contact === undefined)
      return refuseSchedulePlacement(
        walk.site!(),
        `The contact ${timing.contact} of ${intent.subject}.${intent.capability} is none of its events`,
        { ...who, kind: "timing", value: timing.contact },
      );
    // A cut ends the entry early at a share or a named event; a contact
    // after the cut never happens. Both use action-local seconds, so a cut
    // at the contact's own event keeps it.
    const cutResult: ReturnType<typeof cutOf> = checkedCut ??
      cutOf(timing, start, context);
    if (!cutResult.success) return cutResult;
    const cut: IAutoMovieScheduleCut.ICut | undefined = cutResult.value;
    const length: number = cut?.time ?? timing.duration;
    // Timing may place dependencies before this draft. Reserve the draft's
    // index before outcome and state, which can place dependencies too.
    const draft: IAutoMovieScheduleEntry = {
      index: reserveEntry(),
      subject: intent.subject,
      intent,
      start,
      ...(contact === undefined || (cut !== undefined && contact.time > cut.time)
        ? {}
        : { contact: start + contact.time }),
      end: start + length,
      ...(cut === undefined ? {} : { cut }),
      ...(timing.events === undefined
        ? {}
        : {
            events: timing.events.map(
              (e: IAutoMovieMotionEvent): IAutoMovieScheduleCue => ({
                name: e.name,
                time: start + e.time,
              }),
            ),
          }),
    };
    const outcome: IAutoMovieResult<string | undefined, IAutoMovieError.Mapper["schedule" | "motion"], null> =
      walk.read("outcome", () => walk.laws.outcome?.(draft, context));
    if (!outcome.success) return outcome;
    const state: IAutoMovieResult<unknown, IAutoMovieError.Mapper["schedule" | "motion"], null> =
      walk.read("state", () => walk.laws.state?.(draft, context));
    if (!state.success) return state;
    const taken: ReturnType<typeof checkAvailableAnchor> = checkAvailableAnchor();
    if (taken !== undefined) return taken;
    walk.entries.push({
      ...draft,
      ...(outcome.value === undefined ? {} : { outcome: outcome.value }),
      ...(state.value === undefined ? {} : { state: state.value }),
    });
    walk.last = draft.index;
    const anchor: string | undefined = intent.anchor;
    if (anchor !== undefined) {
      walk.anchored.push(draft);
      walk[PLACED_SCHEDULE_ANCHORS]?.set(anchor, draft);
    }
    return { success: true, value: draft.end };
  };
}
