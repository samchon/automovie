import { prepareActionSummary } from "../action-preparation/prepareActionSummary";
import { compileMotionAction } from "../motion-compiler/composition/compileMotionAction";

/**
 * The borne body's coupling as its own act, in no family and over no carrier.
 * Each occurrence binds the carries, the lift's seconds, the cuts and the
 * yielded channels.
 */
export const compileHumanCarriedBorne: ReturnType<typeof compileMotionAction<"borne">> =
  compileMotionAction("borne", prepareActionSummary);
