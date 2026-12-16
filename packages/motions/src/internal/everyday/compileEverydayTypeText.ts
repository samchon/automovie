import { compileFittedSteps } from "../motion-compiler/composition/compileFittedSteps";

/** The typing fit sets its own clock from the last keystroke; typing publishes no phase events. */
export const compileEverydayTypeText: ReturnType<typeof compileFittedSteps<"typing">> =
  compileFittedSteps("typing", {});
