import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieVector3,
} from "@automovie/interface";

/* The link-local bounds and distance field retained by the plan's reader. */
export interface ISegmentColliders extends IAutoMoviePhysicalShapeBounds.IResult {
  read(point: IAutoMovieVector3): { distance: number };
}
