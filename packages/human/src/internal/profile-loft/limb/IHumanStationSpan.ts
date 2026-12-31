/** Interior cut shared by the coordinate lines of one skin. The first cut replaces the initial NaN place. */
export interface IHumanStationSpan {
  place: number;
  /** Index of the lower knot. A cut at a knot belongs to the span on its left. */
  from: number;
  low: number;
  high: number;
  /** Distance between the knots in the same units as place. */
  way: number;
  /** Fractions measured independently from the lower and upper knot. */
  near: number;
  far: number;
}
