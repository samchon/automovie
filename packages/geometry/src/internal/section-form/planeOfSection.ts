import type {
  IAutoMovieOrientedPlane,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieLoftSectionFrame } from "../../geometry/loft/IAutoMovieLoftSectionFrame";
import { cross } from "../vectors/vector3";

/** Carry a section frame in millimetres into the plane in metres that it states. */
export function planeOfSection(
  { origin, u, v }: IAutoMovieLoftSectionFrame,
): IAutoMovieOrientedPlane {
  const x: IAutoMovieVector3 = { x: u[0], y: u[1], z: u[2] };
  const y: IAutoMovieVector3 = { x: v[0], y: v[1], z: v[2] };
  return {
    origin: { x: origin[0] / 1000, y: origin[1] / 1000, z: origin[2] / 1000 },
    x,
    y,
    normal: cross(x, y),
  };
}
