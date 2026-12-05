import { AutoMovieEngineFilmTolerance } from "@automovie/engine";

/**
 * Certify the whole span of a signed-distance function by subdivision. A
 * signed distance changes by at most the distance its probe travels, and the
 * minimum of such distances inherits the same bound. The midpoint's remaining
 * margin therefore covers a whole subspan when it exceeds the maximum probe
 * travel from that midpoint to either end.
 * Parameter gap: The minimum signed distance along a uniform parameter.
 * Parameter travel: The largest change in probe position per unit parameter.
 * Parameter minimum: The required clearance, metres.
 * Returns: Whether all points of the span have the clearance.
 */
export function clearsOverheadSweep(
  gap: (ratio: number) => number,
  travel: number,
  minimum: number,
): boolean {
  function check(start: number, end: number): boolean {
    const mid: number = (start + end) / 2;
    const margin: number = gap(mid) - minimum;
    const movement: number = (travel * (end - start)) / 2;
    if (margin >= movement) return true;
    return (
      margin >= 0 &&
      movement > SWEEP_RESOLUTION &&
      check(start, mid) &&
      check(mid, end)
    );
  }
  return gap(0) >= minimum && gap(1) >= minimum && check(0, 1);
}

/**
 * Refuse an unresolved sweep within one hundredth of the skin distance.
 */
const SWEEP_RESOLUTION: number = AutoMovieEngineFilmTolerance.SELF / 100;
