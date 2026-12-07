import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHeld,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Read the hand holding a prop at entry and refuse when neither does. */
export function holdingSide(
  context: IAutoMovieMotionHumanActionContext,
  effector: IAutoMovieMotionHumanEffectorHeld,
): AutoMovieHumanSide {
  if (context.entry.holds.left === effector.prop) return "left";
  if (context.entry.holds.right === effector.prop) return "right";
  throw new AutoMovieMotionHumanRefusal({
    kind: "participant",
    axis: "effector.prop",
    value: effector.prop,
    reason: `neither hand holds ${effector.prop} when the act begins`,
    fix: "take the prop into a hand before the act, or bear the hand itself",
  });
}
