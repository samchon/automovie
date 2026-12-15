import { AutoMovieCoreKeyframeSearch } from "@automovie/core";
import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

/** Select the same action after the placement-order list is complete. */
export function prepareFindSettledHumanSegment<
  Segment extends Pick<IAutoMovieMotionHumanSegment, "entryTime">,
>(segments: readonly Segment[]): (t: number) => Segment | undefined {
  const entries: Segment[] = [];
  const starts: number[] = [];
  for (let i: number = segments.length - 1; i >= 0; --i) {
    const segment: Segment = segments[i]!;
    const start: number = segment.entryTime;
    const later: number | undefined = starts.at(-1);
    // A later placement starting at or before this one wins its whole span.
    if (later === undefined || start < later) {
      entries.push(segment);
      starts.push(start);
    }
  }
  if (entries.length === 0) return (): undefined => undefined;
  if (entries.length === 1)
    return (t: number): Segment | undefined => starts[0]! <= t ? entries[0] : undefined;
  entries.reverse();
  starts.reverse();
  if (entries.length === 2)
    return (t: number): Segment | undefined =>
      starts[1]! <= t ? entries[1] : starts[0]! <= t ? entries[0] : undefined;
  const after: (t: number) => number =
    AutoMovieCoreKeyframeSearch.prepareFirstAfter(
      entries.length,
      (i: number): number => starts[i]!,
    );
  // Only the completed placement clock is fixed. Reuse its interval in
  // either direction, while returning the live segment on every read.
  let index: number = 0;
  return (t: number): Segment | undefined => {
    if (index >= 0 && starts[index]! <= t &&
        (index + 1 === starts.length || t < starts[index + 1]!))
      return entries[index];
    if (t < starts[0]!) return undefined;
    index = after(t) - 1;
    return entries[index];
  };
}
