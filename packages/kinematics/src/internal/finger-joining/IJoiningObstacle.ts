import type { AutoMovieGeometryPhysics as Physics } from "@automovie/geometry";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** Flesh that a closing digit meets, in the frame of the hand. It gives way a little under a touch. */
export interface IJoiningObstacle {
  /** Metres from a segment to its surface, negative inside. */
  readonly distance: Physics.SegmentDistance;
  /** Whether a segment of a digit can touch it. Every segment can when absent. */
  meets?(bone: AutoMovieHumanoidBone): boolean;
}
