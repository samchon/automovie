import { prepareFirstAfter } from "../keyframes/keyframeSearch/prepareFirstAfter";
import type { IHeldFormationSegment } from "./IHeldFormationSegment";

export function prepareHeldFormationSegments<State>(
  segments: readonly IHeldFormationSegment<State>[],
  identity: State,
): (t: number) => State {
  if (segments.length === 0) return () => identity;
  const first: IHeldFormationSegment<State> = segments[0]!;
  if (segments.length === 1)
    return (t): State =>
      t < first.start ? identity : t < first.end ? first.read(t) : first.retained;
  // A cue can pass only after every preceding cue has passed. The prefix
  // completion times preserve that priority even for overlapping cues.
  let end = -Infinity;
  const times = segments.map((segment): number => {
    end = Math.max(end, segment.start, segment.end);
    return end;
  });
  const after = prepareFirstAfter(times.length, (index) => times[index]!);
  return (t): State => {
    if (t < first.start) return identity;
    const index = after(t);
    const segment = segments[index];
    if (segment !== undefined && t >= segment.start) return segment.read(t);
    return segments[index - 1]!.retained;
  };
}
