/**
 * Retained foot guide splines, including first and second derivatives.
 *
 * The interface package owns these declarations; Human supplies their runtime
 * values.
 */
export namespace IAutoMovieHumanFootGuide {
  /** A guide: its kept knots' stations and places, and their spline's jets. */
  export interface IGuide {
    /** Strictly increasing stations of the kept knots. */
    stations: number[];

    /** Each kept knot's `[across, up]` in its plane, mm. */
    values: number[][];

    /** The spline's first derivatives at the knots. */
    slopes: number[][];

    /** The spline's second derivatives at the knots. */
    curvatures: number[][];
  }
}
