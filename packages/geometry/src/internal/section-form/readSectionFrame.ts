import type {
  IAutoMovieOrientedPlane,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieViewAxis } from "../../geometry/loft/IAutoMovieViewAxis";
import { cross } from "../vectors/vector3";

/** Read an axis that is kept in millimetres as the section plane at a station in metres. */
export function readSectionFrame(
  axis: IAutoMovieViewAxis.IAxis,
  station: number,
): IAutoMovieOrientedPlane {
  const { origin, u, v } = axis.at(1000 * station);
  const x: IAutoMovieVector3 = { x: u[0], y: u[1], z: u[2] };
  const y: IAutoMovieVector3 = { x: v[0], y: v[1], z: v[2] };
  return {
    origin: { x: origin[0] / 1000, y: origin[1] / 1000, z: origin[2] / 1000 },
    x,
    y,
    normal: cross(x, y),
  };
}
