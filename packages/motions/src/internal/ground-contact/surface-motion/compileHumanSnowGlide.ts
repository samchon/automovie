import { prepareActionSummary } from "../../action-preparation/prepareActionSummary";
import { compileMotionAction } from "../../motion-compiler/composition/compileMotionAction";

/** The snow glide's planned clock, base and layers on the reduced summary. */
export const compileHumanSnowGlide: ReturnType<typeof compileMotionAction<"snowGlide">> =
  compileMotionAction("snowGlide", prepareActionSummary);
