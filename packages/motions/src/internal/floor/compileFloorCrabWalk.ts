import { compileFittedSteps } from "../motion-compiler/composition/compileFittedSteps";

/** The crab walk fit sets its own settling and stride clock; only an admitted walk takes its cuts. */
export const compileFloorCrabWalk: ReturnType<typeof compileFittedSteps<"crabWalk">> =
  compileFittedSteps("crabWalk", {});
