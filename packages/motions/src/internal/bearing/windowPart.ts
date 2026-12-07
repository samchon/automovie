import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanPreparedContact,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { holdingSide } from "./holdingSide";

/**
 * The contact-window part a bearing effector's contact is recorded on: the
 * body part itself, or for a held prop's point the hand holding the prop,
 * through which its bearing reaches the body. A worn prop's point is refused,
 * since the entry records which hand holds a prop but not which segment wears
 * one.
 */
export function windowPart(
  context: IAutoMovieMotionHumanActionContext,
  effector: IAutoMovieMotionHumanEffector,
): IAutoMovieMotionHumanPreparedContact["part"] {
  switch (effector.type) {
    case "hand":
      return `${effector.side}Hand`;
    case "foot":
      return `${effector.side}Foot`;
    case "pelvis":
      return "seat";
    case "back":
      return "back";
    case "chest":
      return "chest";
    case "head":
      return "head";
    case "knee":
    case "shin":
      return `${effector.side}LowerLeg`;
    case "elbow":
    case "forearm":
      return `${effector.side}LowerArm`;
    case "held":
      return `${holdingSide(context, effector)}Hand`;
    case "worn":
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "effector",
        value: effector,
        reason: `a point of the worn ${effector.prop} bears where the segment wearing it is`,
        fix: "bear the segment that wears it: the hand for a glove, the forearm for a strapped shield",
      });
  }
}
