import { compileFittedSteps } from "../motion-compiler/composition/compileFittedSteps";

/** The level rope course over its own clock. */
export const prepareRopeLevel: ReturnType<typeof compileFittedSteps<"ropeTraverse">> =
  compileFittedSteps("ropeTraverse", {});
