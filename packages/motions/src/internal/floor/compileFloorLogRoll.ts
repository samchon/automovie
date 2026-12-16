import { compileFittedSteps } from "../motion-compiler/composition/compileFittedSteps";

/** The log roll fit sets its own clock and trailing part; the roll decides at `rolled`. */
export const compileFloorLogRoll: ReturnType<typeof compileFittedSteps<"logRoll">> =
  compileFittedSteps("logRoll", { decisive: "rolled" });
