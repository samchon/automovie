import type { IAutoMovieMotionImport } from "@automovie/interface";

/**
 * Interpretation version of each motion reader.
 *
 * Raise a reader's version with any change that gives the same bytes and options
 * other nodes, takes or values.
 */
export const MOTION_READER_VERSIONS: Readonly<
  Record<IAutoMovieMotionImport.IReading["format"], number>
> = {
  gltf: 2,
  vrma: 2,
  bvh: 1,
};
