import { IAutoMovieTransform } from "@automovie/interface";

/**
 * A coupled parent's world frame over shot time, null where none moves it.
 */
export type ParentPath = (t: number) => IAutoMovieTransform | null;
