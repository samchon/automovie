import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A tangent tried: its violation, its own world tangent and the hand's radius
 * over it and the tangents tried before it, metres.
 */
export interface ITried {
  violation: number;
  tangent: IAutoMovieVector3;
  radius: number;
}
