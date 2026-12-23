import type { IAutoMovieResolvedPose } from "@automovie/interface";

/** A root in the world and, when it was asked for, its velocity. */
export type IRootState = Pick<IAutoMovieResolvedPose.IBody, "root" | "velocity">;
