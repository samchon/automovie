import type {
  IAutoMovieComposition,
  IAutoMovieCompositionAt,
  IAutoMovieError,
  IAutoMovieIntent,
  IAutoMovieResult,
  IAutoMovieScheduleContext,
  IAutoMovieScheduleCue,
  IAutoMovieScheduleWalk,
} from "@automovie/interface";

import type { ISchedulePlacementWalk } from "./ISchedulePlacementWalk";
import { findScheduleAnchor } from "./findScheduleAnchor";
import { leadingScheduleIntent } from "./leadingScheduleIntent";
import { listScheduleAnchors } from "./listScheduleAnchors";
import { listScheduleCueNames } from "./listScheduleCueNames";
import { prepareScheduleResume } from "./prepareScheduleResume";
import { readScheduleAnchor } from "./readScheduleAnchor";
import { readScheduleInstant } from "./readScheduleInstant";
import { refuseSchedulePlacement } from "./refuseSchedulePlacement";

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
 */
export function prepareAtPlacement(
  walk: ISchedulePlacementWalk,
  node: IAutoMovieCompositionAt,
  place: (
    part: IAutoMovieComposition,
  ) => (
    start: number,
  ) => IAutoMovieResult<number, IAutoMovieError.Mapper["schedule" | "motion"], null>,
): (
  start: number,
) => IAutoMovieResult<number, IAutoMovieError.Mapper["schedule" | "motion"], null> {
  const first: IAutoMovieIntent | undefined =
    leadingScheduleIntent(node.part);
  const placePart: ReturnType<typeof place> = place(node.part);
  const resume: ReturnType<typeof prepareScheduleResume> = prepareScheduleResume(
    walk,
    first,
  );
  return (
    start: number,
  ): IAutoMovieResult<number, IAutoMovieError.Mapper["schedule" | "motion"], null> => {
    if (node.event === undefined && node.index !== undefined)
      return refuseSchedulePlacement(
        walk.site!(),
        `The part aligned to ${node.anchor} names occurrence ${node.index} of no event; name the event the index counts`,
        {
          kind: "index",
          subject: first?.subject,
          capability: first?.capability,
          of: node.anchor,
          value: node.index,
        },
      );
    if (
      node.event === undefined &&
      findScheduleAnchor(walk, node.anchor) === undefined &&
      walk.demandAnchor !== undefined
    ) {
      const placement: ReturnType<NonNullable<IAutoMovieScheduleContext["demandAnchor"]>> =
        walk.demandAnchor(node.anchor);
      if (!placement.success) return placement;
    }
    const reading: ReturnType<typeof readScheduleAnchor> =
      readScheduleAnchor(walk, node.anchor);
    if (!reading.success) return reading;
    const source: IAutoMovieScheduleWalk.IAnchorReading | undefined = reading.value;
    const events: readonly IAutoMovieScheduleCue[] | undefined = source?.events;
    let anchor: number | undefined = source?.time;
    if (node.event !== undefined && events !== undefined) {
      const instant: ReturnType<typeof readScheduleInstant> =
        readScheduleInstant(
          walk,
          node.anchor,
          events,
          node.event,
          node.index ?? 0,
          first,
        );
      if (!instant.success) return instant;
      anchor = instant.value;
    }
    if (anchor === undefined)
      return refuseSchedulePlacement(
        walk.site!(),
        events === undefined
          ? `Composition anchor ${node.anchor} is not placed earlier`
          : `Composition anchor ${node.anchor} is a cue track, so the part aligned to it must name one of its events`,
        events === undefined
          ? {
              kind: "anchor",
              subject: first?.subject,
              capability: first?.capability,
              of: node.anchor,
              value: node.anchor,
              alternatives: listScheduleAnchors(walk),
            }
          : {
              kind: "event",
              subject: first?.subject,
              capability: first?.capability,
              of: node.anchor,
              value: "",
              alternatives: listScheduleCueNames(events),
            },
      );
    const target: number = anchor + node.offset;
    const before: number = walk.entries.length;
    if (node.align === undefined) return placeAndResume(target);

    // The part's own instant falls on the target: the laws say when it must
    // start for that, since only they know how long it takes to get there.
    if (first === undefined)
      return refuseSchedulePlacement(
        walk.site!(),
        `The part aligned to ${node.anchor} by its ${node.align} begins with no intent`,
        { kind: "law", of: node.anchor, value: node.align },
      );
    const align: typeof walk.laws.align = walk.laws.align;
    const instant: string = node.align;
    if (align === undefined)
      return refuseSchedulePlacement(
        walk.site!(),
        `${first.subject}.${first.capability} aligns its ${node.align}, which these laws cannot resolve`,
        {
          kind: "law",
          subject: first.subject,
          capability: first.capability,
          of: node.anchor,
          value: "align",
        },
      );
    const aligned: IAutoMovieResult<number | undefined, IAutoMovieError.Mapper["schedule" | "motion"], null> =
      walk.read("align", () =>
        align.call(walk.laws, first, instant, target, {
          start: target,
          entries: walk.entries,
          anchor: {
            of: node.anchor,
            offset: node.offset,
            ...(node.event === undefined ? {} : { event: node.event }),
            ...(node.index === undefined ? {} : { index: node.index }),
            instants: events ?? [],
          },
        }),
      );
    if (!aligned.success) return aligned;
    return aligned.value === undefined
      ? { success: true, value: start }
      : placeAndResume(aligned.value);

    function placeAndResume(at: number): ReturnType<typeof placePart> {
      const placed: ReturnType<typeof placePart> = placePart(at);
      return placed.success
        ? { success: true, value: resume(start, before, placed.value) }
        : placed;
    }
  };
}
