import { compileClockedPlacement } from "../motion-compiler/composition/compileClockedPlacement";

/** The rope swing plan placed on its single fixed phase. */
export const placeRopeSwing: ReturnType<typeof compileClockedPlacement> =
  compileClockedPlacement("swing");
