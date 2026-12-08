import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPlan as IStepOverPathPlan } from "../../foot-support/step-over-path/IPlan";

/**
 * The swing's correction of a posture at a second.
 * Parameter posture: The lowered posture, corrected in place.
 * Parameter t: Seconds.
 * Parameter footings: Each foot's placement and plant at the second.
 * Parameter toes: Each foot's toe extension, degrees.
 * Parameter hips: Both hip joints after the support lowering.
 * Parameter channels: The channels demanded of the plan.
 * Parameter leadLift: The continuous lead clearance after its preparation.
 * Parameter measureLead: Refit a probe starting at that prepared height.
 * Parameter leadToe: The toe extension that shares the prepared lead clock.
 * Returns: The corrected posture.
 */
export type Swing = (
  channels?: readonly AutoMovieMotionHumanChannel[],
  leadLift?: (t: number) => number,
  measureLead?: boolean,
  leadToe?: (t: number) => number,
) => (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
  footings: Record<
    AutoMovieHumanSide,
    ReturnType<IStepOverPathPlan["footAt"][AutoMovieHumanSide]>
  >,
  toes: Record<AutoMovieHumanSide, number>,
  hips: Record<AutoMovieHumanSide, IAutoMovieVector3>,
) => IAutoMovieMotionHumanPosture;
