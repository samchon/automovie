import type { IAutoMovieMotionFrameTargetProportional } from "./IAutoMovieMotionFrameTargetProportional";

/**
 * The spread of a place by the endpoint error of an aimed hand or foot at the
 * performer's skill.
 *
 * @todo Waits for the engine to aim at a site on any link or at a point of any
 *   surface. Then that frame replaces this target.
 */
export interface IAutoMovieMotionFrameTargetScatteredAimed {
  /** The variant's tag. */
  type: "aimed";

  /** The offset's key. */
  key: string;

  /** How far the limb travels to the place. */
  reach: IAutoMovieMotionFrameTargetProportional.IDistance;

  /** The largest offset. */
  bound: IAutoMovieMotionFrameTargetProportional.IDistance;

  /** How many components the offset has: 2 in the tangent plane, or 3. */
  dimensions: 2 | 3;
}
