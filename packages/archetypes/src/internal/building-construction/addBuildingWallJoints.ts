import type {
  IAutoMovieProfilePoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBuildingAssembly } from "./IBuildingAssembly";
import type { IBuildingPlansLevel } from "./IBuildingPlansLevel";
import type { IBuildingWallJoints } from "./IBuildingWallJoints";
import { addBuildingElement } from "./addBuildingElement";
import { buildingHorizontalPlate } from "./buildingHorizontalPlate";
import { buildingRegionModel } from "./buildingRegionModel";

/**
 * Build each planned wall junction.
 */
export function addBuildingWallJoints(
  assembly: IBuildingAssembly,
  level: IBuildingPlansLevel,
  joints: IBuildingWallJoints,
  color: string,
): void {
  for (const { key, hull } of joints.hulls) {
    const id: string = `${level.id}/joint/${key}`;
    addBuildingElement(
      assembly,
      id,
      "wall joint",
      null,
      buildingHorizontalPlate(level.elevation + level.height / 2),
      buildingRegionModel(
        `${assembly.environment.id}/${id}`,
        "wall joint",
        [
          hull.map(
            (point: IAutoMovieVector3): IAutoMovieProfilePoint => ({
              x: point.x,
              y: point.z,
            }),
          ),
        ],
        level.height,
        color,
      ),
    );
  }
}
