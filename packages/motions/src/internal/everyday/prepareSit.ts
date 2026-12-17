import { compileFittedSteps } from "../motion-compiler/composition/compileFittedSteps";

/** The seat fit sets its own clock and decisive cue; the everyday seat publishes no phase events. */
export const prepareSit: ReturnType<typeof compileFittedSteps<"sit">> = compileFittedSteps(
  "sit",
  {},
);
