import { compileFittedSteps } from "../motion-compiler/composition/compileFittedSteps";

/** The approach route sets the travel clock and keeps its supported timing until arrival. */
export const prepareApproach: ReturnType<typeof compileFittedSteps<"approach">> =
  compileFittedSteps("approach", { decisive: "arrive" });
