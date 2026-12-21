import { OBSERVATION_EPSILON } from "../built-space-observation/OBSERVATION_EPSILON";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type { IPlane } from "./IPlane";

const vectorLength = AutoMovieGeometryVector3.length;
const scale = AutoMovieGeometryVector3.scale;

/**
 * Read a plane as a unit normal and its matching offset, or null if degenerate.
 */
export function unitPlane(plane: IPlane): IPlane | null {
  const length: number = vectorLength(plane.normal);
  if (length <= OBSERVATION_EPSILON) return null;
  return {
    normal: scale(plane.normal, 1 / length),
    offset: plane.offset / length,
  };
}
