import { prepareFirstAfter } from "../keyframes/keyframeSearch/prepareFirstAfter";
import type { IHeldFormationPass } from "./IHeldFormationPass";
import type { IHeldFormationReader } from "./IHeldFormationReader";
import type { IHeldFormationSegment } from "./IHeldFormationSegment";

export function prepareHeldFormationSegments<State>(
  segments: readonly IHeldFormationSegment<State>[],
  identity: State,
): IHeldFormationReader<State> {
  // A cue can pass only after every preceding cue has passed. The prefix
  // completion times preserve that priority even for overlapping cues.
  let end = -Infinity;
  const times = segments.map((segment): number => {
    end = Math.max(end, segment.start, segment.end);
    return end;
  });
  const after = prepareFirstAfter(times.length, (index) => times[index]!);
  function passes(start: number, end: number): readonly IHeldFormationPass[] {
    const found: IHeldFormationPass[] = [];
    for (let index: number = after(start); index < segments.length; ++index) {
      const entry: number =
        Math.max(segments[index]!.start, times[index - 1] ?? -Infinity);
      if (entry > end) break;
      found.push({
        index,
        from: entry > start ? null : start,
        to: times[index]! > end ? end : null,
      });
    }
    return found;
  }
  if (segments.length === 0) return Object.assign((): State => identity, { passes });
  const first: IHeldFormationSegment<State> = segments[0]!;
  if (segments.length === 1)
    return Object.assign(
      (t: number): State =>
        t < first.start ? identity : t < first.end ? first.read(t) : first.retained,
      { passes },
    );
  return Object.assign(
    (t: number): State => {
      if (t < first.start) return identity;
      const index = after(t);
      const segment = segments[index];
      if (segment !== undefined && t >= segment.start) return segment.read(t);
      return segments[index - 1]!.retained;
    },
    { passes },
  );
}
