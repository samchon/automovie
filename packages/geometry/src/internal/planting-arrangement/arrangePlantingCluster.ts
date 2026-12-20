import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type {
  IAutoMoviePlantingArrangement,
  IAutoMoviePlantingCluster,
  IAutoMoviePlantingPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { SALT_PLACE_SCALE } from "../planting-salts/SALT_PLACE_SCALE";
import { SALT_PLACE_X } from "../planting-salts/SALT_PLACE_X";
import { SALT_PLACE_YAW } from "../planting-salts/SALT_PLACE_YAW";
import { SALT_PLACE_Z } from "../planting-salts/SALT_PLACE_Z";
import { AutoMovieGeometryWorldSurfaceHeightOperations as SharedWorldSurfaceHeight } from "../../operations/AutoMovieGeometryWorldSurfaceHeightOperations";
const boundWorldPoints = SharedWorldSurfaceHeight.boundWorldPoints;
import { between } from "./between";
import { crowded } from "./crowded";
import { plantingYaw } from "./plantingYaw";

const seededValue = AutoMovieGeometryMath.seededValue;

/**
 * Generate seeded full-TRS members in authored slot order, counting slots
 * rejected after their attempt limit.
 */
export function arrangePlantingCluster(
  cluster: IAutoMoviePlantingCluster,
): IAutoMoviePlantingArrangement {
  const placements: IAutoMoviePlantingPlacement[] = [];
  const spacing: number = cluster.minSpacing * cluster.minSpacing;

  let rejected: number = 0;
  for (let slot: number = 0; slot < cluster.count; ++slot) {
    let placed: boolean = false;
    for (
      let attempt: number = 0;
      attempt < cluster.attempts && !placed;
      ++attempt
    ) {
      const x: number =
        cluster.anchor.x +
        (2 *
          seededValue(
            cluster.seed,
            slot,
            attempt,
            SALT_PLACE_X,
          ) -
          1) *
          cluster.extent.x;
      const z: number =
        cluster.anchor.z +
        (2 *
          seededValue(
            cluster.seed,
            slot,
            attempt,
            SALT_PLACE_Z,
          ) -
          1) *
          cluster.extent.z;
      // With no spacing rule nothing can ever be refused: `dx² + dz² < 0`
      // has no solutions.
      if (cluster.minSpacing > 0 && crowded(placements, spacing, x, z))
        continue;
      placed = true;
      placements.push({
        id: `${cluster.id}#${slot}`,
        slot,
        translation: { x, y: cluster.anchor.y, z },
        rotation: plantingYaw(
          seededValue(cluster.seed, slot, SALT_PLACE_YAW),
          cluster.yawJitter,
        ),
        scale: {
          x: between(
            cluster.scale.min.x,
            cluster.scale.max.x,
            seededValue(cluster.seed, slot, SALT_PLACE_SCALE, 0),
          ),
          y: between(
            cluster.scale.min.y,
            cluster.scale.max.y,
            seededValue(cluster.seed, slot, SALT_PLACE_SCALE, 1),
          ),
          z: between(
            cluster.scale.min.z,
            cluster.scale.max.z,
            seededValue(cluster.seed, slot, SALT_PLACE_SCALE, 2),
          ),
        },
      });
    }
    if (placed === false) ++rejected;
  }
  return {
    cluster: cluster.id,
    domain: cluster.domain,
    placements,
    rejected,
    bounds: boundWorldPoints(
      placements.map(
        (placement: IAutoMoviePlantingPlacement): IAutoMovieVector3 =>
          placement.translation,
      ),
    ),
  };
}
