/**
 * A number drawn by chance and then kept.
 *
 * The draw depends on the seed, on `key` and on what `per` names. The order of
 * the statements and an edit elsewhere never change it. A draw that leads to
 * something impossible is reported like any other wish and is not repeated.
 */
export interface IAutoMovieNumberDrawn {
  /** The variant. */
  readonly type: "drawn";

  /**
   * How it spreads about `mean`. With `even` every value within `deviation` is
   * as likely. With `normal` that is one standard deviation. With `lognormal` it
   * is the standard deviation of the logarithm, and `mean` the middle value.
   */
  readonly law: "even" | "normal" | "lognormal";

  /** The middle value. */
  readonly mean: number;

  /**
   * Its spread, as `law` reads it.
   *
   * @minimum 0
   */
  readonly deviation: number;

  /**
   * Greatest distance from `mean`. The law is cut off at both bounds so no draw
   * lies beyond them. Absent, none.
   *
   * @minimum 0
   */
  readonly most?: number;

  /**
   * Whether every occurrence of the statement draws anew, or each body once for
   * the whole staging, as something that belongs to it, or each pass once.
   *
   * With `pass` all that stands in one pass of the innermost cycle around it and
   * has the same `key` draws the same, such as two moments with one delay. Another
   * pass and another cycle draw anew. Outside every cycle the staging is one pass.
   */
  readonly per: "occurrence" | "body" | "pass";

  /** Tells several draws apart. Equal keys draw the same. Absent, the field. */
  readonly key?: string;

  /**
   * Seed of the draw. Absent, that of the manner that bears on the statement,
   * and without one the number is `mean`.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly seed?: number;
}
