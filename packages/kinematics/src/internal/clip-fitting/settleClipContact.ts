import type {
  IAutoMovieClipContact,
  IAutoMovieDirections,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import { CLIP_DIRECTIONS } from "./CLIP_DIRECTIONS";
import type { ClipFindingReport } from "./ClipFindingReport";
import type { clipFinding } from "./clipFinding";

/**
 * Bring a touch of the map, whose names are known, into one that can be read. `null` when no
 * touch is left.
 *
 * @param duration Seconds of the recording.
 * @param time The shortest span.
 */
export function settleClipContact(
  contact: IAutoMovieClipContact,
  segments: readonly (string | number)[],
  duration: number,
  time: number,
  tell: ClipFindingReport,
): IAutoMovieClipContact | null {
  const { id, point, support, stands, scale, when } = contact;
  const add = (
    kind: Told["kind"],
    path: readonly (string | number)[],
    value: Told["value"],
    expected: string,
    reason: string,
    fix: string,
  ): void =>
    tell({
      kind,
      segments: [...segments, ...path],
      value,
      expected,
      reason,
      fix,
    });
  if (point.link === support.link) {
    add(
      "reference",
      ["support", "link"],
      support.link,
      "Another link, or the world",
      `${id} would touch the link that it is fixed to, so it is left out.`,
      "Name what bears it.",
    );
    return null;
  }
  const hold: { -readonly [Direction in keyof IAutoMovieDirections]: IAutoMovieDirections[Direction] } = {
    ...contact.hold,
  };
  for (const direction of CLIP_DIRECTIONS) {
    const held = hold[direction];
    if (held?.type !== "rested") continue;
    if (held.at) {
      add(
        "unsupported",
        ["hold", direction, "at"],
        null,
        "No moment",
        "The place of a recorded touch comes from all its seconds, and the moment is not read.",
        "Leave the moment out.",
      );
      hold[direction] = { type: "rested" };
    }
    if (direction === "y" && stands) {
      add(
        "unsupported",
        ["hold", "y"],
        null,
        "A height that is held",
        `${id} stands on a support whose place is stated, so its height is stated as well. It is held on it.`,
        "Hold `y` at 0, or at the stated height.",
      );
      hold.y = { type: "held", value: 0 };
    }
  }
  if (scale !== undefined && !(scale > 0))
    add("range", ["scale"], scale, "A factor above 0", `The factor is ${scale}. That of the whole fit is taken.`, "State a factor above 0.");
  const { scale: _, ...bare } = contact;
  const settled: IAutoMovieClipContact = {
    ...bare,
    ...(contact.hold && { hold }),
    ...(scale !== undefined && scale > 0 && { scale }),
  };

  if (when.type === "found") {
    if (!(when.speed > 0)) {
      add(
        "range",
        ["when", "speed"],
        when.speed,
        "A number above 0",
        `speed is ${when.speed}, and nothing is slower, so no touch is found.`,
        "State the threshold for a body of this size.",
      );
      return null;
    }
    const above = (field: "distance" | "gap" | "least"): number => {
      if (when[field] >= 0) return when[field];
      add(
        "range",
        ["when", field],
        when[field],
        "A number of at least 0",
        `${field} is ${when[field]}. It is taken as 0.`,
        "State the threshold for a body of this size.",
      );
      return 0;
    };
    return {
      ...settled,
      when: {
        ...when,
        distance: above("distance"),
        gap: above("gap"),
        least: above("least"),
      },
    };
  }
  let last: number = 0;
  const spans: IAutoMovieMotionInterval[] = [];
  for (
    const [index, { start, end }] of
    [...when.spans.entries()].sort(
      ([, one], [, other]) => one.start - other.start,
    )
  ) {
    const span: IAutoMovieMotionInterval = {
      start: Math.max(start, last),
      end: Math.min(end, duration),
    };
    const isSpan: boolean = span.end - span.start >= time;
    if (isSpan) spans.push(span);
    if (!isSpan || span.start !== start || span.end !== end)
      add("range", ["when", "spans", index], [start, end], `Spans apart, from 0 to ${duration} s, none shorter than ${time} s`,
        `Span ${index} goes from ${start} to ${end} s. ${isSpan ? `It is read from ${span.start} to ${span.end} s` : "It is left out"}.`, "Correct its seconds.");
    last = Math.max(last, span.end);
  }
  if (spans.length === 0) return null;
  return { ...settled, when: { ...when, spans } };
}

type Told = Parameters<typeof clipFinding>[1];
