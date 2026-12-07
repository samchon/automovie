import type { IAutoMoviePose } from "@automovie/interface";

/**
 * A transition's offset of a pose.
 */
export type Offset = (elapsed: number, pose: IAutoMoviePose) => IAutoMoviePose;
