import type { IAutoMovieTrack } from "@automovie/interface";

/** Resolve the glTF sampler interpolation and its specified default. */
export function motionInterpolation(
  value: unknown,
  path: string,
): IAutoMovieTrack["interpolation"] {
  if (value === undefined || value === "LINEAR") return "linear";
  if (value === "STEP") return "step";
  if (value === "CUBICSPLINE") return "cubicspline";
  throw new Error(
    `${path} must be LINEAR, STEP, or CUBICSPLINE, but was ${JSON.stringify(value)}`,
  );
}
