import type {
  IAutoMovieEntity,
  IAutoMovieMotionGround,
  IAutoMovieMotionLegged,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";

import type { ILeggedTableReading } from "../leggedTable-operations/ILeggedTableReading";

/**
 * The entity's pose along a footfall plan: the feet planted and swung by the
 * stride kernel (`AutoMovieEngineMotionStride.preparePlace`) over the plan's
 * stances, the body fitted to the ground over its feet
 * (`AutoMovieEngineMotionGroundFit.preparePlacement`) and sunk by the gait's bob,
 * the head nodded about its neck, each limb's chain brought to its foot, the sole
 * held at its planted heading and aligned to a supplied surface normal. A free
 * chain of three links or more is reached by FABRIK under the rig's joint
 * limits (`AutoMovieEngineMotionChain.prepareReach`) only at its key times, every
 * touchdown and lift-off and the eighths of each swing, and is closed onto its
 * foot in closed form between them (`leggedArticulation`). Other multi-link
 * chains fit their joint tracks at contact, trajectory and refinement keys.
 *
 * The trunk sinks `going * bob * withers / 2 * (1 - cos(2 pi beats phase))`
 * below its trajectory height, as many times a stride as the gait has beats (one
 * for a leaded gait, two otherwise), lowest at the reference foot's touchdown
 * and halfway through the stride. The head pitches within half the gait's nod
 * range: nose-up at the reference foot's lift-off (`support`), at its
 * touchdown (`bob`), or nose-down at the leading fore's touchdown (`lead`). A
 * swinging foot rises over its swing by `sin(pi u)` to the gait's lift, a
 * share of the withers height, or to its elevation, a point on the cannon
 * between the fetlock's and the carpus's or hock's heights at rest. `going`
 * scales the bob, the nod and the lift by the speed against the gait's
 * slowest, so a stand is still.
 */
export interface ILeggedPoseProps<
  Gait extends string,
  Effector extends string,
  Link extends string,
> {
  reading: ILeggedTableReading<Gait, Effector>;
  footfalls: IAutoMovieMotionLegged.IPlan<Gait, Effector>;
  trajectory: IAutoMovieMotionTrajectory.IPlan;
  entity: IAutoMovieEntity<Link>;
  /** The entity's reader, prepared once by the caller. */
  prepared: IAutoMovieEntity.IPrepared<Link, string>;
  neck: Link | undefined;
  ground: IAutoMovieMotionGround | undefined;
  withers: number;
  lean: boolean;
  tail: Link | undefined;
}
