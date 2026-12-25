import type { IAutoMovieVector2 } from "@automovie/interface";

/** Where a taut line touches a circle about the origin, and how far it turns on it. */
export interface ICircleWrap {
  readonly from: IAutoMovieVector2;
  readonly to: IAutoMovieVector2;

  /** Angle from one to the other, radians, positive from +X to +Y. */
  readonly turn: number;
}
