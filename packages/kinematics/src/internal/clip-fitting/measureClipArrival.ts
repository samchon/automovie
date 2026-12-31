import type { IClipFrame } from "./IClipFrame";
import type { IClipNeighbour } from "./IClipNeighbour";
import { weighClipNeighbours } from "./weighClipNeighbours";

/**
 * The speed with which a point came down to its support just before a span, 0 for a span
 * that begins with the recording.
 *
 * It is read from the samples before the span alone, because a blow ends its approach
 * between two of them.
 *
 * @param height Height of the point above its support at a sample.
 * @param index Sample at the start of the contact.
 */
export function measureClipArrival(
  frames: readonly IClipFrame[],
  height: (frame: number) => number,
  index: number,
): number {
  // An unrelated STEP leaves the point at the same height. Use the
  // incoming branch alone and never divide by the zero event duration.
  if (frames[index - 1]?.jumps && frames[index - 1]!.time === frames[index]!.time) {
    if (height(index - 1) !== height(index)) return 0;
    --index;
  }
  const before: IClipNeighbour[] = [];
  for (
    let at: number = index -
    1;
    at >= 0 && before.length < 2 && !frames[at]!.jumps;
    --at
  )
    before.push({ index: at, from: index, seconds: frames[at]!.time - frames[index]!.time });
  if (before.length === 0) return 0;
  const here = height(index);
  const weights: readonly number[] = weighClipNeighbours(before);
  const rise: number = before.reduce(
    (sum, one, order) => sum + weights[order]! * (height(one.index) - here),
    0,
  );
  return Math.max(0, -rise);
}
