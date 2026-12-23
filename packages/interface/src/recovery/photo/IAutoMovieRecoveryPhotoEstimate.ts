import type { AutoMovieRecoveryPhotoSource } from "./AutoMovieRecoveryPhotoSource";

/**
 * What the photos establish about one measure, discriminated by whether it
 * carries millimetres, ratios or nothing.
 */
export type IAutoMovieRecoveryPhotoEstimate<Field extends string = string> =
  | IAutoMovieRecoveryPhotoEstimate.ISupplied<Field>
  | IAutoMovieRecoveryPhotoEstimate.IMeasured<Field>
  | IAutoMovieRecoveryPhotoEstimate.IRelative<Field>
  | IAutoMovieRecoveryPhotoEstimate.IUnresolved<Field>;
export namespace IAutoMovieRecoveryPhotoEstimate {
  /**
   * A measure the caller supplied, checked against every photo that measures it
   * without being scaled by it.
   */
  export interface ISupplied<Field extends string = string> {
    /** Supplied-value discriminant. */
    type: "supplied";

    /** The measure. */
    field: Field;

    /** The supplied value, millimetres. */
    value: number;

    /** The photos' readings, each with its residual from `value`. */
    readings: IReading[];
  }

  /**
   * A measure read in millimetres on scaled photos: the least-squares value of
   * all of them. Each residual shows how far a photo disagrees.
   */
  export interface IMeasured<Field extends string = string> {
    /** Measured-value discriminant. */
    type: "measured";

    /** The measure. */
    field: Field;

    /** The measured value, millimetres. */
    value: number;

    /**
     * How much of an error of the marks reaches the value: its standard
     * deviation where every marked length has one of 1. One photo that shows
     * the measure straight on gives 1, four of them 0.5. Oblique photos that
     * nearly repeat each other give large numbers.
     *
     * @exclusiveMinimum 0
     */
    amplification: number;

    /**
     * Scaled photos' readings in photo order.
     *
     * @minItems 1
     */
    readings: IReading[];
  }

  /**
   * A measure that no photo scales, known only relative to another one seen in
   * the same photo. The other measure in millimetres turns each ratio into a
   * value.
   */
  export interface IRelative<Field extends string = string> {
    /** Relative discriminant. */
    type: "relative";

    /** The measure. */
    field: Field;

    /**
     * Unscaled photos' ratios in photo order.
     *
     * @minItems 1
     */
    ratios: IRatio<Field>[];
  }

  /** A measure the photos leave without a value or ratio. */
  export interface IUnresolved<Field extends string = string> {
    /** Unresolved discriminant. */
    type: "unresolved";

    /** The measure. */
    field: Field;

    /**
     * Why the measure has no value.
     *
     * - `unobserved`: no photo marks the measure with all it needs, or only from
     *   a direction that hides it.
     * - `unscaled`: photos mark it, but none has a scale or a measure to relate
     *   it to.
     * - `undetermined`: the marked directions mix it with another dimension.
     *   A photo from another direction separates them.
     * - `contradicting`: no positive length explains the marks of all photos.
     */
    reason: "unobserved" | "unscaled" | "undetermined" | "contradicting";
  }

  /** One photo's reading of a measure in millimetres. */
  export interface IReading {
    /**
     * Index of the photo in the request.
     *
     * @type uint32
     */
    view: number;

    /**
     * The photo's reading, millimetres. An oblique photo reads the measure with
     * the other dimensions at their estimated values.
     */
    value: number;

    /** The reading less the measure's value, millimetres. */
    residual: number;

    /**
     * `corrected` when a person placed any mark the reading uses, including
     * those of its scale; otherwise `detected`.
     */
    source: AutoMovieRecoveryPhotoSource;
  }

  /** One unscaled photo's reading of a measure as a fraction of another. */
  export interface IRatio<Field extends string = string> {
    /**
     * Index of the photo in the request.
     *
     * @type uint32
     */
    view: number;

    /** The measure that counts as 1. */
    to: Field;

    /**
     * The fraction.
     *
     * @exclusiveMinimum 0
     */
    ratio: number;

    /**
     * `corrected` when a person placed any mark the ratio uses; otherwise
     * `detected`.
     */
    source: AutoMovieRecoveryPhotoSource;
  }
}
