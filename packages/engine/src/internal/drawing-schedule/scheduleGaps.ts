import type { AutoMovieDrawingScheduleSubject, IAutoMovieDrawingGap, IAutoMovieDrawingScheduleRow } from "@automovie/interface";

import { compareCodeUnits } from "../text-order/compareCodeUnits";

/*
 * Count every occurrence represented by unmeasured rows and append that
 * geometry gap beside the subject's fixed undelivered-content gaps, ordered by
 * subject. Row counts preserve grouped populations rather than counting only
 * named prefixes.
 *
 * O(R) row work includes a temporary filtered subset, followed by a fixed-size
 * gap sort. The caller owns the returned gap records and no result is cached.
 */
export function scheduleGaps(
  subject: AutoMovieDrawingScheduleSubject,
  rows: readonly IAutoMovieDrawingScheduleRow[],
): IAutoMovieDrawingGap[] {
  const gaps: IAutoMovieDrawingGap[] = [];
  const unmeasured: number = rows
    .filter(
      (row: IAutoMovieDrawingScheduleRow): boolean =>
        row.basis === "unmeasured",
    )
    .reduce(
      (sum: number, row: IAutoMovieDrawingScheduleRow): number =>
        sum + row.count,
      0,
    );
  // Only an opening or a space can be unmeasured: a connector must state its
  // section before the design validates at all.
  if (unmeasured !== 0)
    gaps.push({
      subject: `${subject}-geometry`,
      status: "not-run",
      reason:
        subject === "space"
          ? `${unmeasured} space(s) state no volume this schedule can bound as a box, so their nominal size is absent rather than zero`
          : `${unmeasured} ${subject}(s) have no geometry to measure, so their nominal size is absent rather than zero`,
      remedy:
        subject === "space"
          ? "state the space's volume as axis-aligned cells or as a closed shell; a purely semantic container legitimately has none, and its contents are measured either way"
          : "author the opening's profile on a boundary that carries a face, or give it a filling element with geometry",
    });
  if (subject === "space")
    gaps.push(
      {
        subject: "space-fit-out",
        status: "unsupported",
        reason:
          "finish, furniture, fixture, equipment, light and service terminal are not scheduled subjects yet, so a room row states its identity, extent, contents and relations only",
        remedy:
          "schedule those subjects once the design carries them; do not read an absent finish row as an unfinished room",
      },
      {
        // What encloses a room, as opposed to what stands in it. A boundary's
        // kind is an open label, so the remedy names the query that answers
        // the question instead of scanning kinds for a fixed word.
        subject: "space-enclosure",
        status: "unsupported",
        reason:
          "a room row states what stands in the space and what it connects to, and nothing about the boundaries that enclose it, so a room bounded by nothing reads exactly like a room whose bounding surfaces are owned by its storey",
        remedy:
          "ask `builtEnvironmentSpaceBoundaries` for the boundaries a space is named on and read their kind and realizing elements; do not read an absent enclosure row as an unenclosed room, and do not scan the kind for a fixed word, because it is an open label",
      },
    );
  else if (subject === "opening")
    gaps.push({
      subject: "opening-performance",
      status: "unsupported",
      reason:
        "the design carries no fill operation, hardware, fire rating or acoustic rating, so the schedule reports type, size and count only",
      remedy:
        "author the opening's operable state and rated properties, then re-derive the schedule",
    });
  else
    gaps.push({
      subject: "traversal-performance",
      status: "unsupported",
      reason:
        "a connector's geometry is scheduled, but passability, reachability, route finding and egress performance are a later stage and were not computed",
      remedy:
        "run a traversal analysis once one exists; do not read a scheduled stair as a stair somebody can climb",
    });
  return gaps.sort(
    (left: IAutoMovieDrawingGap, right: IAutoMovieDrawingGap): number =>
      compareCodeUnits(
        left.subject,
        right.subject,
      ),
  );
}
