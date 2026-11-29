import type { IAutoMovieMotionGoal } from "./IAutoMovieMotionGoal";
import type { IAutoMovieMotionHumanEffector } from "./IAutoMovieMotionHumanEffector";

/**
 * A person's effector held to a target frame: the goal every human authoring
 * command takes (a reach, a grip, a plant, a lean that keeps goals within
 * reach).
 *
 * It is the entity-agnostic goal (`IAutoMovieMotionGoal`) over the person's
 * effectors (`IAutoMovieMotionHumanEffector`). Absent tolerances, margin and
 * delay take the defaults keys `contact.point`, `contact.turn`, `reach.margin`
 * and `partner.reaction`.
 */
export type IAutoMovieMotionHumanEffectorGoal =
  IAutoMovieMotionGoal<IAutoMovieMotionHumanEffector>;
