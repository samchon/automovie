import type { AutoMovieGeometryPhysics as Physics } from "@automovie/geometry";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** What a closing digit meets, in the frame of the hand. */
export interface IClosingObstacle {
  /** Metres from a segment to its surface, negative inside. */
  readonly distance: Physics.SegmentDistance;
  /** Whether it is flesh of a body, which gives way under a touch. */
  readonly flesh: boolean;
  /** Whether a segment of a digit can touch it. */
  meets(bone: AutoMovieHumanoidBone): boolean;
}
