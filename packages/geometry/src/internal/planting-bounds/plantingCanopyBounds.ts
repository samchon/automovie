import type {
  IAutoMovieMesh,
  IAutoMoviePlantingBranch,
  IAutoMoviePlantingLeaf,
  IAutoMovieSoftBounds,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { plantingLeaf } from "../planting-mesh/plantingLeaf";

const rotateVector = AutoMovieGeometryQuaternion.rotateVector;

/**
 * Enclose emitted recipe-local stems and leaf cards for installation
 * containment.
 *
 * Stem endpoints carry radial support perpendicular to their axis. The larger
 * authored end radius covers both the declared taper and the viewer's
 * averaged cylinder.
 *
 * Each leaf carries every point of the given leaf mesh, the stock blade when
 * absent, through its emitted scale, rotation and translation.
 */
export function plantingCanopyBounds(
  branches: readonly IAutoMoviePlantingBranch[],
  leaves: readonly IAutoMoviePlantingLeaf[],
  { positions }: Pick<IAutoMovieMesh, "positions"> = plantingLeaf({}),
): IAutoMovieSoftBounds | null {
  if (branches.length === 0 && leaves.length === 0) return null;
  const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  /** Enclose a point with its support along each axis. */
  function enclose(
    x: number,
    y: number,
    z: number,
    support: IAutoMovieVector3,
  ): void {
    min.x = Math.min(min.x, x - support.x);
    min.y = Math.min(min.y, y - support.y);
    min.z = Math.min(min.z, z - support.z);
    max.x = Math.max(max.x, x + support.x);
    max.y = Math.max(max.y, y + support.y);
    max.z = Math.max(max.z, z + support.z);
  }
  for (const branch of branches) {
    const dx: number = branch.end.x - branch.start.x;
    const dy: number = branch.end.y - branch.start.y;
    const dz: number = branch.end.z - branch.start.z;
    const length: number = Math.hypot(dx, dy, dz);
    const ux: number = length === 0 ? 0 : dx / length;
    const uy: number = length === 0 ? 1 : dy / length;
    const uz: number = length === 0 ? 0 : dz / length;
    const radius: number = Math.max(branch.radiusStart, branch.radiusEnd);
    const support: IAutoMovieVector3 = {
      x: radius * Math.sqrt(Math.max(0, 1 - ux * ux)),
      y: radius * Math.sqrt(Math.max(0, 1 - uy * uy)),
      z: radius * Math.sqrt(Math.max(0, 1 - uz * uz)),
    };
    for (const { x, y, z } of [branch.start, branch.end])
      enclose(x, y, z, support);
  }
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const leaf of leaves)
    for (let i: number = 0; i < positions.length; i += 3) {
      const offset: IAutoMovieVector3 = rotateVector(leaf.rotation, {
        x: positions[i]! * leaf.scale.x,
        y: positions[i + 1]! * leaf.scale.y,
        z: positions[i + 2]! * leaf.scale.z,
      });
      enclose(
        leaf.translation.x + offset.x,
        leaf.translation.y + offset.y,
        leaf.translation.z + offset.z,
        zero,
      );
    }
  return { min, max };
}
