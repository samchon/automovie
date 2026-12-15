import type { IAutoMovieMotionGoal } from "../../../target/IAutoMovieMotionGoal";
import type { IAutoMovieMotionHumanEffector } from "./IAutoMovieMotionHumanEffector";

/**
 * A person's effector held to a target frame: the goal every human authoring
 * command takes (a reach, a grip, a plant, a lean that keeps goals within
 * reach).
 *
 * It is the entity-agnostic goal (`IAutoMovieMotionGoal`) over the person's
 * effectors (`IAutoMovieMotionHumanEffector`). Absent tolerances and margin
 * take the defaults keys `contact.point`, `contact.turn` and `reach.margin`;
 * an absent delay is the performer's draw of the generic reaction range
 * (`AutoMovieMotionHumanVariation.reaction`).
 */
export type IAutoMovieMotionHumanEffectorGoal =
  IAutoMovieMotionGoal<IAutoMovieMotionHumanEffector>;
