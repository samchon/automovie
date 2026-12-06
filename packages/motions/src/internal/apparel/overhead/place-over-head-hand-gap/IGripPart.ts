import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

import type { IObstacle } from "./IObstacle";

/**
 * One grip shape: its bounds at the loop's own frame, whether it clasps the wear
 * socket and its prepared distance to each shape of the partner's upper body.
 */
export interface IGripPart {
  bounds: IAutoMoviePhysicalShapeBounds.IResult;
  clasp: boolean;
  obstacles: IObstacle[];
}
