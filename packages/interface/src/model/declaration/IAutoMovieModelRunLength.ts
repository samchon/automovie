/**
 * Length in metres of a line drawn from straight runs and circular arcs, as a
 * rope of two legs and a half circle.
 */
export interface IAutoMovieModelRunLength<Dimension extends string = string> {
  readonly type: "run-length";

  /** Lengths of the straight runs in metres, none negative. */
  readonly straights: readonly Dimension[];

  /** The arcs the line follows. */
  readonly arcs: readonly IAutoMovieModelRunLength.IArc<Dimension>[];
}
export namespace IAutoMovieModelRunLength {
  /** A circular arc of the line's centre. */
  export interface IArc<Dimension extends string> {
    /** Radius in metres, not negative. */
    readonly radius: Dimension;

    /**
     * Angle the arc sweeps in degrees.
     *
     * @minimum 0
     */
    readonly sweep: number;
  }
}
