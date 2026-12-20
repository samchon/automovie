import type { IAutoMovieSwivelArcs } from "@automovie/interface";

/**
 * Whether two arcs of swivels, degrees, share a swivel: the second taken in the
 * full turn that brings its centre nearest the first's.
 */
export function overlappingArcs(
  a: IAutoMovieSwivelArcs.IArc,
  b: IAutoMovieSwivelArcs.IArc,
): boolean {
  const shift: number =
    360 * Math.round((a.from + a.to - b.from - b.to) / 2 / 360);
  if (b.from + shift <= a.to && a.from <= b.to + shift) return true;
  // At a tangency the admitted interval is a single root. Translating the
  // same limb can round that root to opposite sides of the same angle.
  // Compare these roots at the precision of a turn. Keep every interval
  // with positive width and all physical joint limits exact.
  return a.from === a.to && b.from === b.to &&
    Math.abs(a.from - (b.from + shift)) <= Number.EPSILON * 360;
}
