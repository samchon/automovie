import { compileFittedSteps } from "../motion-compiler/composition/compileFittedSteps";

/** The upright rope course over its own clock. */
export const prepareRopeUpright: ReturnType<typeof compileFittedSteps<"ropeUpright">> =
  compileFittedSteps("ropeUpright", {});
