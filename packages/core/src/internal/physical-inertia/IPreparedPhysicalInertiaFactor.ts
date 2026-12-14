import type { IAutoMovieVector3 } from "@automovie/interface";

/** Fixed-frame operations over the copied upper triangle of a physical inertia tensor. */
export interface IPreparedPhysicalInertiaFactor {
  /** Solve A*x=vector in the shared frame. */
  solve(vector: IAutoMovieVector3): IAutoMovieVector3;

  /** Apply A*vector in the shared frame. */
  apply(vector: IAutoMovieVector3): IAutoMovieVector3;
}
