import type {
  IAutoMovieComposition,
  IAutoMovieCompositionAt,
  IAutoMovieIntent,
  IAutoMovieIntentTiming,
  IAutoMovieMotionEvent,
  IAutoMovieResult,
  IAutoMovieScheduleContext,
  IAutoMovieScheduleCue,
  IAutoMovieScheduleCut,
  IAutoMovieScheduleEntry,
  IAutoMovieScheduleError,
  IAutoMovieScheduleSite,
  IAutoMovieScheduleWalk,
} from "@automovie/interface";

import { AutoMovieEngineScheduleCut } from "./AutoMovieEngineScheduleCut";
import { AutoMovieEngineScheduleError } from "./AutoMovieEngineScheduleError";
import { AutoMovieEngineScheduleWalk } from "./AutoMovieEngineScheduleWalk";

/**
 * The two placements of a composition's leaves and joints that the walk does
 * not do itself: an intent placed on the film clock, and a part placed at an
 * anchor's instant.
 */
export namespace AutoMovieEngineSchedulePlace {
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
   * @throws {AutoMovieEngineScheduleError} When its duration is negative, its
   *   contact names none of its events, its cut is invalid, or its anchor is
   *   already placed.
   */
  export function prepareIntent(
    walk: IAutoMovieScheduleWalk.IWalk,
    intent: IAutoMovieIntent,
    reserveIndex: () => number = (): number => walk.entries.length,
    site: (start: number) => IAutoMovieScheduleSite = (start) => ({
      placement: { type: "intent", intent },
      slot: walk.entries.length,
      start,
      ...(intent.until?.type === "anchor-event"
        ? { ordinal: intent.until.index ?? 0 }
        : {}),
    }),
  ): (start: number) => number {
    const who: Pick<IAutoMovieScheduleError.IProps, "subject" | "capability"> =
      {
        subject: intent.subject,
        capability: intent.capability,
      };
    const cutOf: (
      timing: IAutoMovieIntentTiming,
      start: number,
      context: IAutoMovieScheduleContext,
    ) => IAutoMovieScheduleCut.ICut | undefined =
      AutoMovieEngineScheduleCut.prepareOf(walk, intent);
    function requireAvailableAnchor(): void {
      if (
        intent.anchor === undefined ||
        (AutoMovieEngineScheduleWalk.anchored(walk, intent.anchor) === undefined &&
          AutoMovieEngineScheduleWalk.track(walk, intent.anchor) === undefined)
      )
        return;
      throw new AutoMovieEngineScheduleError(
        `Duplicate composition anchor ${intent.anchor}`,
        {
          ...who,
          code: "duplicate",
          of: intent.anchor,
          value: intent.anchor,
          alternatives: AutoMovieEngineScheduleWalk.placed(walk),
        },
      );
    }
    return (start: number): number => {
      requireAvailableAnchor();
      let checked: IAutoMovieScheduleCut.ICut | undefined;
      const context: IAutoMovieScheduleContext = {
        start,
        entries: walk.entries,
        ...(intent.until === undefined || intent.until.type === "proximity"
          ? {}
          : {
              checkCut: (
                timing: IAutoMovieIntentTiming,
              ): IAutoMovieResult<number, IAutoMovieScheduleError.IDiagnostic, null> => {
                checked = undefined;
                try {
                  checked = cutOf(timing, start, context);
                  return { success: true, value: checked?.time ?? timing.duration };
                } catch (error) {
                  if (!(error instanceof AutoMovieEngineScheduleError)) throw error;
                  return { success: false, value: null, errors: [error.describe(site(start))] };
                }
              },
            }),
        ...(walk.demand === undefined ? {} : { demand: walk.demand }),
        ...(walk.horizon === undefined ? {} : { horizon: walk.horizon }),
        ...(walk.meeting === undefined ? {} : { meeting: walk.meeting }),
        ...(walk.demandAnchor === undefined
          ? {}
          : { demandAnchor: walk.demandAnchor }),
      };
      const timing: IAutoMovieIntentTiming = walk.laws.timing(intent, context);
      if (timing.refused === true) return start;
      if (timing.duration < 0)
      throw new AutoMovieEngineScheduleError(
        `Invalid duration of ${intent.subject}.${intent.capability}`,
        { ...who, code: "timing", value: timing.duration },
      );
      // The contact is one of the timing's events, placed where that event is.
      const contact: IAutoMovieMotionEvent | undefined =
        timing.contact === undefined
          ? undefined
          : timing.events?.find(
              (e: IAutoMovieMotionEvent): boolean => e.name === timing.contact,
            );
      if (timing.contact !== undefined && contact === undefined)
      throw new AutoMovieEngineScheduleError(
        `The contact ${timing.contact} of ${intent.subject}.${intent.capability} is none of its events`,
        { ...who, code: "timing", value: timing.contact },
      );
      // A cut ends the entry early at a share or a named event; a contact
      // after the cut never happens. Both use action-local seconds, so a cut
      // at the contact's own event keeps it.
      const cut: IAutoMovieScheduleCut.ICut | undefined =
        checked ?? cutOf(timing, start, context);
      const length: number = cut?.time ?? timing.duration;
      // Timing may place dependencies before this draft. Reserve the draft's
      // index before outcome and state, which can place dependencies too.
      const draft: IAutoMovieScheduleEntry = {
      index: reserveIndex(),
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
              (
                e: IAutoMovieMotionEvent,
              ): IAutoMovieScheduleCue => ({
                name: e.name,
                time: start + e.time,
              }),
            ),
          }),
    };
      const outcome: string | undefined = walk.laws.outcome?.(draft, context);
      const state: unknown = walk.laws.state?.(draft, context);
      walk.entries.push({
        ...draft,
        ...(outcome === undefined ? {} : { outcome }),
        ...(state === undefined ? {} : { state }),
      });
      walk.last = draft.index;
      if (intent.anchor !== undefined) {
        requireAvailableAnchor();
        walk.anchored.push(draft);
      }
      return draft.end;
    };
  }

  /**
   * Prepare to place a part at an anchor's instant plus an offset, or, when it
   * names an `align`, at the start the laws say makes its instant fall there.
   *
   * An anchored action offers events through its realized closing second.
   * Without an event name, placement uses its contact if it still plays
   * and its start otherwise.
   *
   * @param walk The walk.
   * @param node The `at` node.
   * @param place The walk's placement of a node, for the part.
   * @returns The placement at the cursor, film seconds: where the sequence goes on (`resume`): the part's end when it cuts
   *   its own subject's action that set the cursor, else the later of the
   *   cursor and the part's end, film seconds.
   * @throws {AutoMovieEngineScheduleError} When the anchor or its event is not
   *   placed, an occurrence index names no event, the part has no intent to
   *   align, or the laws cannot align.
   */
  export function prepareAt(
    walk: IAutoMovieScheduleWalk.IWalk,
    node: IAutoMovieCompositionAt,
    place: (part: IAutoMovieComposition) => (start: number) => number,
  ): (start: number) => number {
    const first: IAutoMovieIntent | undefined =
      AutoMovieEngineScheduleWalk.leading(node.part);
    const placePart: (start: number) => number = place(node.part);
    const resume: IResume = prepareResume(walk, first);
    return (start: number): number => {
    // An index counts the occurrences of an event; with no event it would
    // be read as nothing and the part placed at the anchor's contact.
      if (node.event === undefined && node.index !== undefined)
      throw new AutoMovieEngineScheduleError(
        `The part aligned to ${node.anchor} names occurrence ${node.index} of no event; name the event the index counts`,
        {
          code: "index",
          subject: first?.subject,
          capability: first?.capability,
          of: node.anchor,
          value: node.index,
        },
      );
      // An anchor a waiting part of an open group holds is placed first
      // (`IAutoMovieScheduleContext.demandAnchor`), as a law's read of it is.
      if (
      node.event === undefined &&
      AutoMovieEngineScheduleWalk.anchored(walk, node.anchor) === undefined &&
      walk.demandAnchor !== undefined
    )
      walk.demandAnchor(node.anchor);
      const source: IAutoMovieScheduleWalk.IAnchorReading | undefined =
      AutoMovieEngineScheduleWalk.readAnchor(walk, node.anchor);
      const events: readonly IAutoMovieScheduleCue[] | undefined = source?.events;
      const anchor: number | undefined =
      node.event === undefined
        ? source?.time
        : events === undefined
          ? undefined
          : AutoMovieEngineScheduleWalk.instant(
              node.anchor,
              events,
              node.event,
              node.index ?? 0,
              first,
            );
      if (anchor === undefined)
        throw new AutoMovieEngineScheduleError(
          events === undefined
            ? `Composition anchor ${node.anchor} is not placed earlier`
            : `Composition anchor ${node.anchor} is a cue track, so the part aligned to it must name one of its events`,
          events === undefined
            ? {
                code: "anchor",
                subject: first?.subject,
                capability: first?.capability,
                of: node.anchor,
                value: node.anchor,
                alternatives: AutoMovieEngineScheduleWalk.placed(walk),
              }
            : {
                code: "event",
                subject: first?.subject,
                capability: first?.capability,
                of: node.anchor,
                value: "",
                alternatives: events
                  .map((e: IAutoMovieScheduleCue): string => e.name)
                  .filter((event, at, list): boolean => list.indexOf(event) === at),
              },
        );
      const target: number = anchor + node.offset;
      const before: number = walk.entries.length;
      if (node.align === undefined)
        return resume(start, before, placePart(target));

      // The part's own instant falls on the target: the laws say when it must
      // start for that, since only they know how long it takes to get there.
      if (first === undefined)
        throw new AutoMovieEngineScheduleError(
          `The part aligned to ${node.anchor} by its ${node.align} begins with no intent`,
          { code: "law", of: node.anchor, value: node.align },
        );
      if (walk.laws.align === undefined)
        throw new AutoMovieEngineScheduleError(
          `${first.subject}.${first.capability} aligns its ${node.align}, which these laws cannot resolve`,
          {
            code: "law",
            subject: first.subject,
            capability: first.capability,
            of: node.anchor,
            value: "align",
          },
        );
      const aligned: number | undefined = walk.laws.align(
        first, node.align, target,
        {
          start: target,
          entries: walk.entries,
          anchor: {
            of: node.anchor,
            offset: node.offset,
            ...(node.event === undefined ? {} : { event: node.event }),
            ...(node.index === undefined ? {} : { index: node.index }),
            instants: events ?? [],
          },
        },
      );
      return aligned === undefined
        ? start
        : resume(start, before, placePart(aligned));
    };
  }

  /*
   * Where a sequence goes on from the cursor, how many entries were placed
   * before the part, and the part's end, film seconds.
   */
  type IResume = (start: number, before: number, end: number) => number;

  /*
   * Prepare where a sequence goes on after a part placed at an instant: from the later
   * of the cursor and the part's end, unless the part starts inside the action
   * of its own subject that set the cursor. That action is cut where the part
   * starts (the laws' cancel tables say whether it may be), so what follows
   * starts from the part's end, not from the cut action's uncut one.
   * @param walk The walk.
   * @param first The part's leading intent.
   * @returns The reader of where the sequence goes on, film seconds.
   */
  function prepareResume(
    walk: IAutoMovieScheduleWalk.IWalk,
    first: IAutoMovieIntent | undefined,
  ): IResume {
    return (start: number, before: number, end: number): number => {
      // A law's demand may place another part's entries among the part's own
      // (`IAutoMovieScheduleContext.demand`), so the part is found by its intent.
      const placed: IAutoMovieScheduleEntry | undefined = walk.entries.find(
        (e: IAutoMovieScheduleEntry, i: number): boolean =>
          i >= before && e.intent === first,
      );
      const cut: boolean =
        first !== undefined &&
        placed !== undefined &&
        walk.entries
          .slice(0, before)
          .some(
            (e: IAutoMovieScheduleEntry): boolean =>
              e.subject === first.subject &&
              e.end === start &&
              e.start <= placed.start &&
              placed.start < e.end,
          );
      return cut ? end : Math.max(start, end);
    };
  }
}
