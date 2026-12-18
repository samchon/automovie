/**
 * A dimension that follows from others, as a fish's mass from its length or a
 * tree's from the trunk's diameter.
 *
 * It is the sum of its terms, each `factor * product((dimension / per) ^ power)
 * * exp(exponent)`: one term is a measured power law, two are a load that adds a
 * share of itself, and an exponent writes a regression fitted to a logarithm.
 *
 * @template Dimension The family's dimensions.
 */
export interface IAutoMovieModelLaw<Dimension extends string = string> {
  /**
   * The terms that add up to the dimension, in its declared unit.
   *
   * @minItems 1
   */
  terms: readonly IAutoMovieModelLaw.ITerm<Dimension>[];

  /**
   * The most it may be, in its declared unit: a sum above it gives this, as a
   * bat's grip runs the share of its length the handle takes, but no farther
   * than two hands reach.
   */
  most?: number;
}
export namespace IAutoMovieModelLaw {
  /** One product of powers. */
  export interface ITerm<Dimension extends string = string> {
    /** Finite coefficient. */
    factor: number;

    /**
     * The finite power of each dimension, which may follow from another law. A
     * plain number takes the dimension in its declared unit.
     */
    powers?: Readonly<Partial<Record<Dimension, number | IPower>>>;

    /** Terms whose sum is the exponent of `e` the product is multiplied by. */
    exponent?: readonly ITerm<Dimension>[];

    /**
     * Thresholds the term counts above, each in its dimension's declared unit:
     * the term adds only while every named dimension exceeds its threshold, and
     * nothing at or below it, as an escalator adds a flat step above a 6 m rise.
     */
    above?: Readonly<Partial<Record<Dimension, number>>>;

    /**
     * The finite power of the cosine of each named dimension, an angle in
     * degrees: a ray's reach along an axis is its length times the cosine of its
     * angle from that axis.
     */
    cosines?: Readonly<Partial<Record<Dimension, number>>>;
  }

  /** A power of a dimension measured in another unit or against a mean. */
  export interface IPower {
    /** Finite power. */
    power: number;

    /**
     * What the dimension is divided by first, in its declared unit: `0.01` for a
     * law fitted to centimetres.
     *
     * @exclusiveMinimum 0
     */
    per: number;
  }
}
