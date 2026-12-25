import type {
  IAutoMovieGeometryError,
  IAutoMovieMeshPlanting,
  IAutoMoviePlantingBranch,
  IAutoMoviePlantingGrownOrgan,
  IAutoMoviePlantingMeshPlan,
  IAutoMoviePlantingOrganPlace,
  IAutoMovieResult,
} from "@automovie/interface";

import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import type { IKeptPlantingOrgan } from "./IKeptPlantingOrgan";
import type { IPlantingLimb } from "./IPlantingLimb";
import type { IPreparedPlantingMesh } from "./IPreparedPlantingMesh";
import { PLANTING_WOOD } from "./PLANTING_WOOD";
import { keepPlantingOrgan } from "./keepPlantingOrgan";
import { limbPlanting } from "./limbPlanting";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/**
 * Choose and count what a level draws before any buffer exists, as the planning
 * pass of ProcThreeTree's `src/lod.js` `grids` does (68fe2ed).
 *
 * @reference [ProcThreeTree](https://github.com/SamG-Coder/ProcThreeTree): the counting
 * pass
 */
export function preparePlantingMesh(
  props: IAutoMovieMeshPlanting.IProps,
): IAutoMovieResult<IPreparedPlantingMesh, IAutoMovieGeometryError, null> {
  const { plant, detail }: IAutoMovieMeshPlanting.IProps = props;
  if (!Number.isFinite(detail.tolerance) || detail.tolerance <= 0)
    return refuseGeometry("mesh", "a plant's drawing tolerance must be positive", {
      path: "$input.detail.tolerance",
      value: detail.tolerance,
    });
  if (
    detail.ringSpacing !== undefined &&
    (!Number.isFinite(detail.ringSpacing) || detail.ringSpacing <= 0)
  )
    return refuseGeometry("mesh", "a plant's ring spacing must be positive", {
      path: "$input.detail.ringSpacing",
      value: detail.ringSpacing,
    });
  const limbed = limbPlanting(plant, detail);
  if (!limbed.success) return limbed;
  const limbs: IPlantingLimb[] = limbed.value;
  const kept: IKeptPlantingOrgan[] = plant.organs.map(
    (organ: IAutoMoviePlantingGrownOrgan): IKeptPlantingOrgan =>
      keepPlantingOrgan(organ, detail),
  );
  const drawn: Set<string> = new Set();
  const wood: IAutoMoviePlantingMeshPlan.IPart = {
    id: PLANTING_WOOD,
    vertices: 0,
    triangles: 0,
    drawn: [],
    growth: 1,
    cover: 1,
  };
  for (const { branches, sides, points, rooted } of limbs) {
    for (const branch of branches) drawn.add(branch.id);
    // Each ring repeats its first corner where the texture closes, and an end
    // that shows is closed by a polygon of its own.
    const ends: number = rooted ? 2 : 1;
    wood.vertices += points.length * (sides + 1) + ends * sides;
    wood.triangles += 2 * sides * (points.length - 1) + ends * (sides - 2);
  }
  wood.drawn = plant.branches
    .filter((branch: IAutoMoviePlantingBranch): boolean => drawn.has(branch.id))
    .map((branch: IAutoMoviePlantingBranch): string => branch.id);
  return {
    success: true,
    value: {
      plan: {
        parts: [
          wood,
          ...kept.map((
            { places, mesh, growth, cover }: IKeptPlantingOrgan,
            index: number,
          ): IAutoMoviePlantingMeshPlan.IPart => ({
            id: plant.organs[index]!.id,
            vertices: places.length * (mesh.positions.length / 3),
            triangles: places.length * (mesh.indices!.length / 3),
            drawn: places.map((place: IAutoMoviePlantingOrganPlace): string => place.id),
            growth,
            cover,
          })),
        ],
      },
      limbs,
      kept,
    },
  };
}
