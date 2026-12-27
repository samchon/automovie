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
