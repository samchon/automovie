import { compileFittedSteps } from "../motion-compiler/composition/compileFittedSteps";

/** The fitted rope course alone over its own clock, yielding no channel. */
export const prepareMonkeyTraverse: ReturnType<typeof compileFittedSteps<"ropeTraverse">> =
  compileFittedSteps("ropeTraverse", { yields: [] });
