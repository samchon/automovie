import type { AutoMovieGeometryKeyframeSearch } from "../../../math/optimization/AutoMovieGeometryKeyframeSearch";

/**
 * Prepare the search for the lower index of the segment around a time on an
 * ordered clock.
 *
 * Provide at least two strictly increasing finite keys and a finite time.
 * Out-of-range times select the nearest end segment. An exact interior key
 * uses the preceding or following segment according to exactKey.
 *
 * Pass the previous answer as `hint` for constant work across up to two
 * boundaries in either direction. Three.js's Interpolant.evaluate (MIT,
 * 2010-2026 three.js authors) checks for a wrap on a backward seek, scans
 * two neighbouring segments and bisects the remaining range on a miss.
 * The caller owns the hint as in SciPy's interval search.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the search of a key
 * interval from its last answer
 * @reference [SciPy](https://github.com/scipy/scipy): the hint that the caller owns
 * @see https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/math/Interpolant.js#L113-L226
 * @see https://github.com/scipy/scipy/blob/e29dcb65a2040f04819b426a04b60d44a8f69c04/scipy/interpolate/_ppoly.pyx#L69-L91
 */
export function prepareSegment(
  length: number,
  timeAt: (index: number) => number,
  exactKey: AutoMovieGeometryKeyframeSearch.Tie,
): (t: number, hint?: number) => number {
  const final: number = length - 2;
  const next: boolean = exactKey === "next";
  // The key at `index` lies before `t` on this tie rule.
  function before(index: number, t: number): boolean {
    const time: number = timeAt(index);
    return time < t || (time === t && next);
  }
  return (t: number, hint?: number): number => {
    // The answer stays in [low, high]. Each probe excludes its boundary
    // from the remaining search, including the shared edge of two segments.
    let low: number = 0;
    let high: number = final;
    if (
      hint !== undefined &&
      Number.isInteger(hint) &&
      hint >= 0 &&
      hint <= final
    ) {
      if (hint > 0 && !before(hint, t)) {
        if (hint === 1 || !before(1, t)) return 0;
        low = 1;
        high = hint - 1;
        for (let step: number = 1; step <= 2 && high > low; ++step) {
          if (before(high, t)) return high;
          --high;
        }
      } else {
        low = hint;
        for (let step: number = 0; step <= 2 && low < high; ++step) {
          if (!before(low + 1, t)) return low;
          ++low;
        }
      }
    }
    while (low < high) {
      const middle: number = low + Math.ceil((high - low) / 2);
      if (before(middle, t)) low = middle;
      else high = middle - 1;
    }
    return low;
  };
}
