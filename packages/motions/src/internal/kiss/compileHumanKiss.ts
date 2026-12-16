import { compileMotionAction } from "../motion-compiler/composition/compileMotionAction";
import { compileMotionSummary } from "../motion-compiler/composition/compileMotionSummary";

/**
 * The kiss's approach, contact and parting in its own family, over no
 * carrier, with the kiss's own cut table.
 */
export const compileHumanKiss: ReturnType<typeof compileMotionAction<"kiss">> =
  compileMotionAction("kiss", compileMotionSummary("tail", { family: "kiss" }));
