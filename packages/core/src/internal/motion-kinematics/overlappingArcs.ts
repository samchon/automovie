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
  return b.from + shift <= a.to && a.from <= b.to + shift;
}
