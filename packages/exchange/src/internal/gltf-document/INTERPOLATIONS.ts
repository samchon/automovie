import type { AutoMovieInterpolation } from "@automovie/interface";

/** Map glTF animation sampler names to SDK interpolation modes. */
export const INTERPOLATIONS: Readonly<Record<string, AutoMovieInterpolation>> = {
  LINEAR: "linear",
  STEP: "step",
  CUBICSPLINE: "cubicspline",
};
