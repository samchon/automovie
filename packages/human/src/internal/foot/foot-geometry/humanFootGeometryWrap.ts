import { HUMAN_FOOT_GEOMETRY_TWO_PI } from "./HUMAN_FOOT_GEOMETRY_TWO_PI";

/** A phase in [0, 2pi). */
export function humanFootGeometryWrap(t: number): number {
  return ((t %
    HUMAN_FOOT_GEOMETRY_TWO_PI) +
    HUMAN_FOOT_GEOMETRY_TWO_PI) %
    HUMAN_FOOT_GEOMETRY_TWO_PI;
}
