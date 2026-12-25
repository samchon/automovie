import type { IAutoMovieMotionSpatialPath } from "@automovie/interface";

import type { IAutoMovieGeometryPath } from "../../motion/IAutoMovieGeometryPath";
import { spatialFrame } from "./spatialFrame";
import { spatialPathTable } from "./spatialPathTable";

export function prepareSpatialPath(
  path: IAutoMovieMotionSpatialPath,
): IAutoMovieGeometryPath | null {
  const table = spatialPathTable(path);
  return table &&
    { length: table.length, at: (distance) => spatialFrame(table, distance) };
}
