import { compileFittedSteps } from "../motion-compiler/composition/compileFittedSteps";

/** The fall sets free-fall, inflation and descent; only a placed descent reaches the decisive touchdown. */
export const prepareCanopyDescent: ReturnType<typeof compileFittedSteps<"fall">> =
  compileFittedSteps("fall", { decisive: "touchdown" });
