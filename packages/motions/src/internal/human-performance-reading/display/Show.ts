import type { IAutoMoviePose } from "@automovie/interface";

/** Apply a display-only pose projection for a single performer. */
export type Show = (time: number, pose: IAutoMoviePose) => IAutoMoviePose;
