import type { AutoMovieCoreMotionDistalTwist } from "../../motion/evaluation/AutoMovieCoreMotionDistalTwist";

/**
 * A twist's effector miss, radians, and in paired mode the projection it shows.
 */
export interface IMiss {
  miss: number;
  projection: AutoMovieCoreMotionDistalTwist.IProjection | undefined;
}
