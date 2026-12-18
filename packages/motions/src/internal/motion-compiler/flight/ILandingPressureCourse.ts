import type { IAutoMovieVector3 } from "@automovie/interface";

/** Where the ground must push and how the body comes to rest above it. */
export interface ILandingPressureCourse {
  /** The centre of pressure, held throughout, metres; `y` is zero. */
  readonly point: IAutoMovieVector3;

  /**
   * The level way the mass centre has made at a second after the touchdown,
   * metres; `y` is zero.
   */
  readonly way: (t: number) => IAutoMovieVector3;
}
