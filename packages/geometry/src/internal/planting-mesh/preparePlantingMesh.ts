import { AutoMovieGeometryResultOperations } from "../../operations/AutoMovieGeometryResultOperations";
import type {
  IAutoMovieGeometryError,
  IAutoMovieMesh,
  IAutoMovieMeshPlanting,
  IAutoMoviePlantingBranch,
  IAutoMoviePlantingLeaf,
  IAutoMoviePlantingMeshPlan,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IPlantingLimb } from "./IPlantingLimb";
import { PLANTING_BLADE } from "./PLANTING_BLADE";
import type { IKeptPlantingLeaves } from "./IKeptPlantingLeaves";
import { keepPlantingLeaves } from "./keepPlantingLeaves";
import { limbPlanting } from "./limbPlanting";
import type { IPreparedPlantingMesh } from "./IPreparedPlantingMesh";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/**
 * Choose and count what a level draws before any buffer exists, as the planning
 * pass of ProcThreeTree's `src/lod.js` `grids` does (68fe2ed).
 */
export function preparePlantingMesh(
  props: IAutoMovieMeshPlanting.IProps,
): IAutoMovieResult<IPreparedPlantingMesh, IAutoMovieGeometryError, null> {
  const { plant, detail }: IAutoMovieMeshPlanting.IProps = props;
  if (!(detail.tolerance > 0))
    return refuseGeometry("mesh", "a plant's drawing tolerance must be positive", {
      path: "$input.detail.tolerance",
      value: detail.tolerance,
    });
  if (detail.ringSpacing !== undefined && !(detail.ringSpacing > 0))
    return refuseGeometry("mesh", "a plant's ring spacing must be positive", {
      path: "$input.detail.ringSpacing",
      value: detail.ringSpacing,
    });
  const leaf: IAutoMovieMesh = props.leaf ?? PLANTING_BLADE;
  if (leaf.indices === null || leaf.normals === null || leaf.uvs === null)
    return refuseGeometry("mesh", "a plant's leaf needs indices, normals and texture coordinates", {
      path: "$input.leaf",
      value: null,
    });
  const limbs: IPlantingLimb[] = limbPlanting(plant, detail);
  const kept: IKeptPlantingLeaves = keepPlantingLeaves(plant.leaves, detail);
  const drawn: Set<string> = new Set();
  const wood: IAutoMoviePlantingMeshPlan.ICount = { vertices: 0, triangles: 0 };
  for (const { branches, sides, points, rooted } of limbs) {
    for (const branch of branches) drawn.add(branch.id);
    // Each ring repeats its first corner where the texture closes, and an end
    // that shows is closed by a polygon of its own.
    const ends: number = rooted ? 2 : 1;
    wood.vertices += points.length * (sides + 1) + ends * sides;
    wood.triangles += 2 * sides * (points.length - 1) + ends * (sides - 2);
  }
  return {
    success: true,
    value: {
      plan: {
        wood,
        leaves: {
          vertices: kept.leaves.length * (leaf.positions.length / 3),
          triangles: kept.leaves.length * (leaf.indices.length / 3),
        },
        branchIds: plant.branches
          .filter((branch: IAutoMoviePlantingBranch): boolean => drawn.has(branch.id))
          .map((branch: IAutoMoviePlantingBranch): string => branch.id),
        leafIds: kept.leaves.map((item: IAutoMoviePlantingLeaf): string => item.id),
        leafGrowth: kept.growth,
        leafCover: kept.cover,
      },
      limbs,
      kept,
      leaf,
    },
  };
}
