import type { IAutoMovieVector3 } from "@automovie/interface";

/** The face of a solid on which a line ends, in the axes of the solid. */
export interface ILandingFace {
  /**
   * What makes the face round. Absent, it is a plane.
   *
   * With `axis` it goes around the solid's own +Y through `centre`, and without one it is a ball about it.
   */
  readonly round?: {
    readonly centre: IAutoMovieVector3;
    readonly radius: number;
    readonly axis: boolean;
  };

  /** Metres from the end of the line to the rim of the face, without a bound where it has none. */
  readonly margin: number;

  /**
   * Metres from a point beyond the end of the line to every other face, without a bound where there is none
   * behind it. A line that starts between both starts inside of the solid.
   */
  readonly inner: number;
}
