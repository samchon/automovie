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
 * @param seen The point seen from its support at each sample.
 */
export function measureClipArrival(
  frames: readonly IClipFrame[],
  seen: readonly Float64Array[],
  start: number,
): number {
  const index: number = frames.findIndex(({ time }) => time >= start);
  const before: IClipNeighbour[] = [];
  for (
    let at: number = index -
    1;
    at >= 0 && before.length < 2 && !frames[at]!.jumps;
    --at
  )
    before.push({ index: at, from: index, seconds: frames[at]!.time - frames[index]!.time });
  const weights: readonly number[] = weighClipNeighbours(before);
  const rise: number = before.reduce(
    (sum, one, order) => sum + weights[order]! * (seen[one.index]![1]! - seen[index]![1]!),
    0,
  );
  return Math.max(0, -rise);
}
