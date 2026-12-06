import type {
  IAutoMovieConstructionLocalScaleMinorant,
  IAutoMovieConstructionLocalScaleMinorantResultRefused,
} from "@automovie/interface";

/** Refuse with the failing numerical stage and the owner's reason. */
export function createConstructionLocalScaleMinorantRefuse(
  stage: IAutoMovieConstructionLocalScaleMinorantResultRefused["stage"],
  index: number | null,
  reason: string,
): IAutoMovieConstructionLocalScaleMinorant.IResult {
  return { success: false, stage, index, reason };
}
