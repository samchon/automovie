import type { IAutoMovieValidatePose } from "@automovie/interface";

export type IPreparedPoseInput = Omit<IAutoMovieValidatePose.IInput, "skeleton">;
