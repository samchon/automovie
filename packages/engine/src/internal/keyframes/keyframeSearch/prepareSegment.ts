import type { AutoMovieEngineKeyframeSearch } from "../../../math/AutoMovieEngineKeyframeSearch";

/**
 * Prepare the search for the lower index of the segment around a time on an
 * ordered clock.
 *
 * Provide at least two strictly increasing finite keys and a finite time.
 * Out-of-range times select the nearest end segment. An exact interior key
 * uses the preceding or following segment according to exactKey.
 *
 * A caller reading nearby times may pass its previous answer as `hint`. The
 * hint's segment and the next are checked first, then bisection runs, so the
 * answer never depends on the hint and a read stays logarithmic. SciPy threads
 * the prior interval through a query batch the same way.
 *
 * @see https://github.com/scipy/scipy/blob/e29dcb65a2040f04819b426a04b60d44a8f69c04/scipy/interpolate/_ppoly.pyx#L69-L91
 */
export function prepareSegment(
  length: number,
  timeAt: (index: number) => number,
  exactKey: Tie,
): (t: number, hint?: number) => number {
  const final: number = length - 2;
  const next: boolean = exactKey === "next";
  // The key at `index` lies before `t` on this tie rule.
  const before = (index: number, t: number): boolean => {
    const time: number = timeAt(index);
    return time < t || (time === t && next);
  };
  // Strictly increasing keys make `index` the answer exactly when its key lies
  // before `t` (or it is the first) and the following key does not.
  const holds = (index: number, t: number): boolean =>
    (index === 0 || before(index, t)) && (index === final || !before(index + 1, t));
  return (t: number, hint?: number): number => {
    // A hint outside the segment range, such as one kept from a longer clip,
    // falls through to bisection.
    if (hint !== undefined && hint >= 0 && hint <= final) {
      if (holds(hint, t)) return hint;
      if (hint < final && holds(hint + 1, t)) return hint + 1;
    }
    let low: number = 0;
    let high: number = final;
    while (low < high) {
      const middle: number = low + Math.ceil((high - low) / 2);
      if (before(middle, t)) low = middle;
      else high = middle - 1;
    }
    return low;
  };
}

type Tie = AutoMovieEngineKeyframeSearch.Tie;
