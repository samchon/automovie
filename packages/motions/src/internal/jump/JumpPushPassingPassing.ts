import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The bump that opens the pass at a ratio of the reaching foot's path.
 * Parameter into: The reaching ankle's end, world metres.
 * Parameter ratio: The path's ratio.
 * Returns: The bump, world metres.
 */
export type JumpPushPassingPassing = (
  into: IAutoMovieVector3,
  ratio: number,
) => IAutoMovieVector3;
