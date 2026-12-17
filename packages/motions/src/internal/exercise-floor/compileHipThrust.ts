import { compileFittedSteps } from "../motion-compiler/composition/compileFittedSteps";

/** The bench stances fit their own support clock; only a complete set decides at its last thrust. */
export const compileHipThrust: ReturnType<typeof compileFittedSteps<"stanceDuration">> =
  compileFittedSteps("stanceDuration", {});
