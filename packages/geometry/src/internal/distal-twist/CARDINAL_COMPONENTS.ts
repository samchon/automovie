import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The readers of the cardinal coordinates in quaternion-vector order.
 */
export const CARDINAL_COMPONENTS: readonly ((
  vector: IAutoMovieVector3,
) => number)[] = [
  (vector: IAutoMovieVector3): number => vector.x,
  (vector: IAutoMovieVector3): number => vector.y,
  (vector: IAutoMovieVector3): number => vector.z,
];
