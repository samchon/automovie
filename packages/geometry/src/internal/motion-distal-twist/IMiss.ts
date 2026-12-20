import type { AutoMovieGeometryMotionDistalTwist } from "../../motion/chain/AutoMovieGeometryMotionDistalTwist";

/**
 * A twist's effector miss, radians, and in paired mode the projection it shows.
 */
export interface IMiss {
  miss: number;
  projection: AutoMovieGeometryMotionDistalTwist.IProjection | undefined;
}
