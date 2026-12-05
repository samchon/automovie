import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

/**
 * The alternatives of `ReaderPartner`'s site.
 */
export type ReaderPartner =
  | IAutoMovieMotionHumanActionContext.IPartner
  | readonly IAutoMovieMotionHumanActionContext.IPartner[];
