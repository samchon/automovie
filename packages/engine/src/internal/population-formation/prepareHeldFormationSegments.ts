import { prepareFirstAfter } from "../keyframes/keyframeSearch/prepareFirstAfter";
import type { IHeldFormationSegment } from "./IHeldFormationSegment";

export function prepareHeldFormationSegments<State>(
  segments: readonly IHeldFormationSegment<State>[],
  identity: State,
): (t: number) => State {
  // A cue can pass only after every preceding cue has passed. The prefix
  // completion times preserve that priority even for overlapping cues.
  let end = -Infinity;
  const times = segments.map((segment): number => {
    end = Math.max(
      end,
      Number.isNaN(segment.start) ? -Infinity : segment.start,
      Number.isNaN(segment.end) ? -Infinity : segment.end,
    );
    return end;
  });
  const after = prepareFirstAfter(
    times.length,
    (index) => times[index]!,
  );
  return (t): State => {
    if (segments.length === 0 || t < segments[0]!.start) return identity;
    const index = Number.isNaN(t) ? segments.length : after(t);
    const segment = segments[index];
    if (segment !== undefined && !(t < segment.start)) return segment.read(t);
    return segments[index - 1]!.retained;
  };
}
