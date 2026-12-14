import { OBSERVATION_EPSILON } from "../built-space-observation/OBSERVATION_EPSILON";
import { length as vectorLength } from "../vectors/vector3/length";
import { scale } from "../vectors/vector3/scale";
import type { IPlane } from "./IPlane";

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
