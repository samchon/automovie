import type {
  IAutoMoviePlantingBranch,
  IAutoMoviePlantingGrownOrgan,
  IAutoMovieSoftBounds,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { plantingOrganMesh } from "../planting-mesh/plantingOrganMesh";

const rotateVector = AutoMovieGeometryQuaternion.rotateVector;

/**
 * Enclose emitted recipe-local stems and organs for installation
 * containment.
 *
 * Stem endpoints carry radial support perpendicular to their axis. The larger
 * authored end radius covers both the declared taper and the viewer's
 * averaged cylinder.
 *
 * Each organ carries every point of its mesh, the stock blade when absent,
 * through its emitted scale, rotation and translation.
 */
export function plantingCanopyBounds(
  branches: readonly IAutoMoviePlantingBranch[],
  organs: readonly Pick<IAutoMoviePlantingGrownOrgan, "mesh" | "places">[],
): IAutoMovieSoftBounds | null {
  if (branches.length === 0 && organs.every(({ places }): boolean => places.length === 0))
    return null;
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
    const length: number = hypotBinary64(dx, dy, dz);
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
  for (const organ of organs) {
    const { positions } = plantingOrganMesh(organ);
    for (const { translation, rotation, scale } of organ.places)
      for (let i: number = 0; i < positions.length; i += 3) {
        const offset: IAutoMovieVector3 = rotateVector(rotation, {
          x: positions[i]! * scale.x,
          y: positions[i + 1]! * scale.y,
          z: positions[i + 2]! * scale.z,
        });
        enclose(
          translation.x + offset.x,
          translation.y + offset.y,
          translation.z + offset.z,
          zero,
        );
      }
  }
  return { min, max };
}
