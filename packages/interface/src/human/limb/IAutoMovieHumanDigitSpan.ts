/**
 * Phalanx identity and normalized palmar/dorsal section proportions relative to
 * a root half-width.
 *
 * The interface package owns these declarations; AutoMovieHumanDigitSpan in
 * Human supplies their runtime values.
 */
export namespace IAutoMovieHumanDigitSpan {
  /** Which phalanx. */
  export type Phalanx = "proximal" | "middle" | "distal";

  /**
   * Measurements at the web, proximal and distal interphalangeal joints,
   * and cap start. The web half width sets the common unit.
   */
  export type Knots = readonly [IKnot, IKnot, IKnot, IKnot];

  /** The three shares at one station, over the root half width. */
  export interface IKnot {
    /**
     * Half width.
     *
     * @exclusiveMinimum 0
     */
    width: number;

    /**
     * Palmar or plantar depth from the bone.
     *
     * @exclusiveMinimum 0
     */
    palmar: number;

    /**
     * Dorsal depth from the bone.
     *
     * @exclusiveMinimum 0
     */
    dorsal: number;
  }

  /** A span's fixed inputs. */
  export interface IInput {
    /**
     * The finger's root half width, mm.
     *
     * @exclusiveMinimum 0
     */
    root: number;

    /** Measured section proportions, defaulting to the span prior. */
    knots?: Knots;

    /**
     * Section palmar apex share, as a share of the ellipse's curvature (1 is
     * the ellipse).
     */
    apex: number;
  }
}
