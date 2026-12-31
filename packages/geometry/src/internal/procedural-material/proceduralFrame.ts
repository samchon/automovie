import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieGeometryMaterial } from "../../material/AutoMovieGeometryMaterial";
import { cross } from "../vectors/tuple3/cross";
import { proceduralAcross } from "./proceduralAcross";
import { unit } from "./unit";

export function proceduralFrame(
  axis: IAutoMovieVector3,
): AutoMovieGeometryMaterial.IProceduralFrame {
  const along: [number, number, number] = unit([axis.x, axis.y, axis.z]);
  const across: [number, number, number] = proceduralAcross(along);
  return { along, across, normal: cross(along, across) };
}
