import * as testInputs from "@automovie/config/test-inputs";
import type { IAutoMovieRig } from "@automovie/interface";

/**
 * The two skeletons of the 0.6 m walk at 0f50041a8a and before b20d59cc4a.
 * Their root is on the floor. The ankles stand 0.1 m above it at rest.
 */
export function createLimbWalker(layout: "flat" | "marked"): IAutoMovieRig {
  return testInputs.createLimbWalker(layout);
}
