import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A foot's landing: its own place, the other foot's, the centre, whether the
 * step mirrors the stance, and the step's index.
 */
export type IFoot = (
  own: IAutoMovieMotionHumanFoot.IPlacement,
  other: IAutoMovieMotionHumanFoot.IPlacement,
  centre: IAutoMovieVector3,
  mirrored: boolean,
  index: number,
) => IAutoMovieMotionHumanFoot.IPlacement;
