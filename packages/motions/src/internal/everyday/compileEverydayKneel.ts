import { compileFittedSteps } from "../motion-compiler/composition/compileFittedSteps";

/** The kneel transition fit sets its own clock and decisive cue; a refused transition keeps its own yields. */
export const compileEverydayKneel: ReturnType<typeof compileFittedSteps<"kneelTransition">> =
  compileFittedSteps("kneelTransition", {});
