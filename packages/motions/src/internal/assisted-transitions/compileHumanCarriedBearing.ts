import { compileMotionAction } from "../motion-compiler/composition/compileMotionAction";
import { compileMotionSummary } from "../motion-compiler/composition/compileMotionSummary";

/**
 * The bearer's coupling over its own act, claiming only the holding arms.
 * Each occurrence binds the carries, the lift's seconds and the cuts.
 */
export const compileHumanCarriedBearing: ReturnType<typeof compileMotionAction<"bearing">> =
  compileMotionAction(
    "bearing",
    compileMotionSummary("tail", { overlay: true }),
  );
