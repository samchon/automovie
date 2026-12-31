import type { IAutoMovieVector3 } from "@automovie/interface";

/** A measured border that every way out of the middle passes exactly once. */
export interface ISwingBorder {
  /** Greatest change of the size of a swing for one degree of it in any direction. */
  readonly steepest: number;

  /**
   * Directions in `x` and `y` of the swing, of length 1, at which the border has a corner.
   */
  readonly corners: readonly { readonly x: number; readonly y: number }[];

  /** Find the part of the border between two rows by an azimuth, degrees. */
  readonly partOf: (azimuth: number) => number;

  /** Read the border on the line of one part, also right at its ends. */
  readonly read: (part: number, azimuth: number) => ISwingBorder.IPlace;

  /**
   * Read the change of the size for one degree of `x` and of `y`, on the side of one part.
   *
   * @param x Swing about `side`, degrees, not 0 together with `y`.
   * @param azimuth Where its direction passes the border, degrees.
   */
  readonly slopeAt: (
    part: number,
    azimuth: number,
    x: number,
    y: number,
  ) => { readonly x: number; readonly y: number };
}
export namespace ISwingBorder {
  /** One place on the border. */
  export interface IPlace {
    /** Unit direction of the axis there. */
    readonly edge: IAutoMovieVector3;

    /** Its change for one radian of azimuth. */
    readonly run: IAutoMovieVector3;

    /** Angle from the axis in the middle to it, radians. */
    readonly angle: number;

    /**
     * Change of the azimuth about the middle for one radian about the pole, times the square of
     * the sine of {@link angle}. Above 0 the border goes around the middle.
     */
    readonly facing: number;

    /** Size of the change of the greatest angle for the same angle of azimuth. */
    readonly tilt: number;
  }
}
