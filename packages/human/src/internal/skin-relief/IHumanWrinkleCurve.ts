/**
 * One wrinkle: a polyline on the unwrapped face and its cross-section, as UMA's
 * `Curve`. Lengths are millimetres.
 */
export interface IHumanWrinkleCurve {
  /** Flat `[across, up]` per point. A single point is a dimple. */
  readonly points: Float64Array;

  /** Arc length at each point. */
  readonly along: Float64Array;

  /** Whole arc length. */
  readonly length: number;

  /** Valley depth. */
  readonly depth: number;

  /** Valley half width, a Gaussian sigma. */
  readonly width: number;

  /** Shoulder width as a multiple of `width`. */
  readonly shoulder: number;

  /** Shoulder height relative to `depth`. */
  readonly roll: number;

  /** Height of a raised roll on one side, or zero. */
  readonly bulge: number;

  /** Distance of that roll from the line. */
  readonly bulgeOffset: number;

  /** Half width of that roll. */
  readonly bulgeWidth: number;

  /** One puts the roll on the left of the line's direction, minus one on its right. */
  readonly bulgeSide: number;

  /** Lengths over which the two ends fade. */
  readonly taper: readonly [number, number];

  /** Relative depth variation along the line. */
  readonly wander: number;

  /** Share of the line that drops out, from zero to one. */
  readonly breaks: number;

  /** Signed 32-bit seed of the variation along the line. */
  readonly seed: number;

  /** Facial zone the line shows in, an index of `HUMAN_WRINKLE_ZONE`. */
  readonly zone: number;

  /** Second zone the line shows in, or zero. */
  readonly pairZone: number;

  /** Distance past which the line changes nothing. */
  readonly reach: number;

  /** Lowest place the line reaches. */
  readonly low: readonly [number, number];

  /** Highest place the line reaches. */
  readonly high: readonly [number, number];
}
