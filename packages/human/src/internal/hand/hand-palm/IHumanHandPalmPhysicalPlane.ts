import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * One physical reference plane in capture-world millimetres.
 */
export interface IHumanHandPalmPhysicalPlane {
  /**
   * Absolute capture-world millimetre origin.
   */
  origin: AutoMovieVector3Tuple;
  /**
   * Unit first tangent in capture-world axes.
   */
  u: AutoMovieVector3Tuple;
  /**
   * Unit second tangent after the native chart reflection.
   */
  v: AutoMovieVector3Tuple;
  /**
   * Distal normal derived from the retained chart handedness.
   */
  normal: AutoMovieVector3Tuple;
}
