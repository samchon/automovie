import type { AutoMovieEngineMotionDistalTwist } from "../../motion/AutoMovieEngineMotionDistalTwist";

/**
 * A twist's effector miss, radians, and in paired mode the projection it shows.
 */
export interface IMiss {
  miss: number;
  projection: AutoMovieEngineMotionDistalTwist.IProjection | undefined;
}
