import type { IAutoMovieMotionHumanWalkFacingToward } from "./IAutoMovieMotionHumanWalkFacingToward";
import type { IAutoMovieMotionHumanWalkFacingYaw } from "./IAutoMovieMotionHumanWalkFacingYaw";

/**
 * How much of its speed and step a walk keeps when the body does not face the
 * way it goes: all of it forward, `BACKWARD` going backward, and going sideways
 * the step that does not cross the feet, the feet's rest separation, blended by
 * the squared cosine and sine of the angle between the way and the facing at
 * the walk's start. The cadence is the gait's own either way.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanWalkFacing {
  /**
   * Which way a walking body faces, apart from the way it goes: a fixed
   * heading, degrees about +Y (0 faces +Z), or the heading toward a floor point
   * turned by `turn` degrees (0 when absent), read where each footprint lies
   * (`walkSteps`).
   */
  export type IFacing =
    | IAutoMovieMotionHumanWalkFacingYaw
    | IAutoMovieMotionHumanWalkFacingToward;
}
