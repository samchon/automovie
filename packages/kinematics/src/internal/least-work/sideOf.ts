import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigSymmetryMap,
} from "@automovie/interface";

/**
 * The half turn whose opposite mirrors the axes of a frame for a map of a rig: about the axis
 * nearest to the normal of a mirror. A turn mirrors nothing.
 *
 * It is the rule by which a statement is read through a symmetry, so that a wish on one side
 * has the numbers of the same wish on the other.
 */
export function sideOf(map: IAutoMovieRigSymmetryMap): IAutoMovieQuaternion {
  if (map.type === "turn") return AutoMovieGeometryQuaternion.identity();
  const [x, y, z] = [
    Math.abs(map.normal.x),
    Math.abs(map.normal.y),
    Math.abs(map.normal.z),
  ];
  if (x >= y && x >= z) return { x: 1, y: 0, z: 0, w: 0 };
  return y >= z ? { x: 0, y: 1, z: 0, w: 0 } : { x: 0, y: 0, z: 1, w: 0 };
}
