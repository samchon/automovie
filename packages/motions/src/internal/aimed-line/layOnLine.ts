import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanReachGoalStage,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * Lay a held weapon at a pose in a line of aim, read as the action starts, from
 * one instant until another, or until the next stage.
 */
export function layOnLine<Instant extends string>(
  weapon: IAutoMovieMotionHumanEffectorHeld,
  line: IAutoMovieMotionFrameTarget,
  pose: IAutoMovieRigidTransform,
  start: Instant,
  end?: Instant,
): IAutoMovieMotionHumanReachGoalStage<Instant> {
  return {
    type: "goal",
    goal: {
      effector: weapon,
      target: { type: "offset", of: line, transform: pose },
      align: "frame",
      track: "frozen",
    },
    start,
    end,
  };
}
