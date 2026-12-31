/** The metres of a way at its knots, and how far they can be off. */
export interface IWayMetres {
  /** Metres from the begin at each knot. All from one on are `Infinity` where they overflow. */
  readonly metres: Float64Array;

  /** Bound of the error of each of them, metres, rounding included. `Infinity` on overflow. */
  readonly difference: number;
}
