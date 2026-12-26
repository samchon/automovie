import type { IAutoMovieVector3 } from "@automovie/interface";

/** A convex polytope enclosed between two parallel planes across its thinnest face. */
export interface IThinnestFace {
  /** All corners of the solid, in the frame in which it is placed. */
  readonly corners: readonly IAutoMovieVector3[];

  /** Unit direction across the enclosing planes. */
  readonly normal: IAutoMovieVector3;

  /** Distance of the middle plane from the origin along `normal`, metres. */
  readonly middle: number;

  /** Distance from one enclosing plane to the other, metres. */
  readonly thickness: number;
}
