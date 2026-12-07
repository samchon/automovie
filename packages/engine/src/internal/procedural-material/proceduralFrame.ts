import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineMaterial } from "../../material/AutoMovieEngineMaterial";
import { cross } from "./cross";
import { unit } from "./unit";

export function proceduralFrame(axis: IAutoMovieVector3): AutoMovieEngineMaterial.IProceduralFrame {
  const along: [number, number, number] = unit([axis.x, axis.y, axis.z]);
  let across: [number, number, number] = cross(along, [0, 0, 1]);
  if (Math.hypot(...across) < 1e-6) across = cross(along, [1, 0, 0]);
  across = unit(across);
  return { along, across, normal: cross(along, across) };
}
