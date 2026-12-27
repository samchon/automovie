import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ITrackEnd } from "./ITrackEnd";

/** The height of a point of the second frame over the XZ plane of the first one. */
export function heightOf(
  { place, axes }: Pick<ITrackEnd, "place" | "axes">,
  point: IAutoMovieVector3,
): number {
  return place[1]! +
    point.x * axes[1]! +
    point.y * axes[4]! +
    point.z * axes[7]!;
}
