import type { AutoMovieGeometryKeyframeSearch } from "../../../math/optimization/AutoMovieGeometryKeyframeSearch";
import { prepareSegment } from "./prepareSegment";

/**
 * Keep one interval per sweep, as in Three.js Interpolant.evaluate (MIT).
 *
 * Clamping extends the first and last segments beyond the outer keys.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the interval kept between
 * two reads
 * @see https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/math/Interpolant.js#L113-L226
 */
export function prepareSegmentSweep(
  length: number,
  timeAt: (index: number) => number,
  exactKey: AutoMovieGeometryKeyframeSearch.Tie,
): (t: number) => number {
  const search: ReturnType<typeof prepareSegment> = prepareSegment(
    length,
    timeAt,
    exactKey,
  );
  const final: number = length - 2;
  const next: boolean = exactKey === "next";
  let hint: number | undefined;
  let start: number = Infinity;
  let end: number = -Infinity;
  return (t: number): number => {
    if (next ? start <= t && t < end : start < t && t <= end) return hint!;
    const index: number = search(t, hint);
    // Publish both bounds together after the last caller-supplied read.
    const lower: number = index === 0 ? -Infinity : timeAt(index);
    const upper: number = index === final ? Infinity : timeAt(index + 1);
    start = lower;
    end = upper;
    hint = index;
    return index;
  };
}
