import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

/** Prepare the lowest solid surfaces of a quadruped's parts. */
/** Read a posed part's lowest surface height in metres. */
export type QuadrupedRestFloorPartFloor = (
  part: IAutoMovieModelPart,
  transform: IAutoMovieTransform | null,
) => number;
