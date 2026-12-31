import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanoidSurfaceRegion } from "../humanoid-rom/IHumanoidSurfaceRegion";

/**
 * The ray of a region.
 *
 * @param station Place of its station.
 * @param exit Where a ray leaves the segment.
 */
export function regionSurfaceRay(
  { beside, direction }: Pick<IHumanoidSurfaceRegion.IDefinition, "beside" | "direction">,
  station: IAutoMovieVector3,
  exit: (
    origin: IAutoMovieVector3,
    direction: IAutoMovieVector3,
  ) => IAutoMovieVector3,
): { origin: IAutoMovieVector3; direction: IAutoMovieVector3 } {
  return {
    origin: beside
      ? AutoMovieGeometryVector3.prepareLerp(station, exit(station, beside.toward))(beside.share)
      : station,
    direction,
  };
}
