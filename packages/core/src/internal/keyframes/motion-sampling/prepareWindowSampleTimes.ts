import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Prepare the seconds of a finite ordered window at a finite positive Hz rate,
 * retaining both endpoints and coalescing instants that round together. A
 * zero-width window returns one instant; the caller owns the new array.
 */
export function prepareWindowSampleTimes(
  start: number,
  end: number,
  sampleRate: number,
): number[] {
  if (start === end) return [start];
  // An ordered window and a positive rate define the grid's domain.
  if (start > end || sampleRate <= 0)
    throw new RangeError("The sample window must fit an ordered seconds grid.");
  // Opposite finite ends can overflow their own difference; halving both
  // keeps the frame count representable.
  const span: number = end - start;
  const frames: number = Math.ceil(
    span === Infinity
      ? (end * 0.5 - start * 0.5) * sampleRate * 2
      : span * sampleRate,
  );
  // The 32-bit array length needs room for the start as well as every frame.
  if (frames >= powBinary64(2, 32) - 1)
    throw new RangeError("The sample window must fit an ordered seconds grid.");

  const times: number[] = [start];
  let prior: number = start;
  for (let index: number = 1; index < frames; ++index) {
    const offset: number = index / sampleRate;
    // A subnormal rate can overflow the offset.
    const t: number =
      offset === Infinity
        ? (start * 0.5 + (index * 0.5) / sampleRate) * 2
        : start + offset;
    if (t >= end) break;
    if (t > prior) {
      times.push(t);
      prior = t;
    }
  }
  times.push(end);
  return times;
}
