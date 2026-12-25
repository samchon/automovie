import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieGeometryMaterial } from "../../material/AutoMovieGeometryMaterial";
import { weldDistance } from "../mesh-topology/weldDistance";
import { cross } from "../vectors/tuple3/cross";
import { unit } from "./unit";

export function proceduralFrame(
  axis: IAutoMovieVector3,
): AutoMovieGeometryMaterial.IProceduralFrame {
  const along: [number, number, number] = unit([axis.x, axis.y, axis.z]);
  let across: [number, number, number] = cross(along, [0, 0, 1]);
  if (Math.hypot(...across) <= weldDistance(1)) across = cross(along, [1, 0, 0]);
  across = unit(across);
  return { along, across, normal: cross(along, across) };
}
