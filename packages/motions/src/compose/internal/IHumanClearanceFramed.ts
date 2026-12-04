import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

export type IHumanClearanceFramed = IAutoMovieMotionHumanColliders.IFramed & {
  /** The position in a fixed profile when placement can omit segments. */
  prepared?: number;
};
