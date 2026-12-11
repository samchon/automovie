import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";


/**
 * The hand that holds a prop as the act begins, refused when none does.
 */
export function holdingSide(
  context: IAutoMovieMotionHumanActionContext,
  prop: string,
): AutoMovieHumanSide {
  if (context.entry.holds.left === prop) return "left";
  if (context.entry.holds.right === prop) return "right";
  throw createHumanMotionAbort({
    kind: "affordance",
    axis: "effector.prop",
    value: prop,
    reason: `no hand holds ${prop} as the action begins`,
    fix: "take hold of the prop in an earlier action, or aim a bone",
  });
}
