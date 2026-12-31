import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The plane of a face, the line of an edge or a corner, seen from a point on a straight way.
 *
 * The vector to the point from its nearest place on a plane, a line or a corner is linear in the share of
 * the way. So the square of the distance is a quadratic, and the direction turns in one plane.
 */
export interface ISurfaceCarrier {
  /** That vector at the begin of the way, in units of the way. */
  readonly start: IAutoMovieVector3;
  /** By what it changes over the whole way. */
  readonly along: IAutoMovieVector3;
  /** Units by which it may be off on the straight way itself. */
  readonly error: number;
  /** First and last share at which the nearest place can lie on the face or the edge itself. */
  readonly from: number;
  readonly to: number;
  /** The same for any point that lies beside the way by no more than the way states. */
  readonly wide: readonly [from: number, to: number];
  /** Corners of the triangle that belong to it, three numbers each: three, two or one. */
  readonly corners: readonly number[];
}
