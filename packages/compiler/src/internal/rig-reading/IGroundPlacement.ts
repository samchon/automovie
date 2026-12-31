import type { IAutoMovieEnvironment } from "@automovie/interface";

/** The address and rest frame needed to bind a replacement, without a model publication. */
export type IGroundPlacement = Pick<IAutoMovieEnvironment.IPlacement, "path" | "iterations" | "frame">;
