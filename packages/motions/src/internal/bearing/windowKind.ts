import type {
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanPreparedContact,
} from "@automovie/interface";

/**
 * The kind of contact a bearing part makes: a foot plants, the pelvis sits,
 * anything else bears.
 */
export function windowKind(
  effector: IAutoMovieMotionHumanEffector,
): IAutoMovieMotionHumanPreparedContact["kind"] {
  if (effector.type === "foot") return "plant";
  if (effector.type === "pelvis") return "seat";
  return "bear";
}
