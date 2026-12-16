import { compileFittedSteps } from "../motion-compiler/composition/compileFittedSteps";

/** A reception fits its own clock; a carried receiver overlays the carrier, and only a catch decides at contact. */
export const compileCourtCatch: ReturnType<typeof compileFittedSteps<"catch">> =
  compileFittedSteps("catch", { family: "catchObject", decisive: "contact" });
