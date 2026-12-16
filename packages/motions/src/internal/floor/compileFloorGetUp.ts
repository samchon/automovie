import { compileFittedSteps } from "../motion-compiler/composition/compileFittedSteps";

/** The rise fits its route on the authored clock; only a completed rise decides at `standing`. */
export const compileFloorGetUp: ReturnType<typeof compileFittedSteps<"getUp">> =
  compileFittedSteps("getUp", { decisive: "standing" });
