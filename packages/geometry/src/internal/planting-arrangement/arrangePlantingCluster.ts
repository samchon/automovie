import type {
  IAutoMoviePlantingArrangement,
  IAutoMoviePlantingCluster,
  IAutoMoviePlantingPlacement,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import * as SharedWorldSurfaceHeight from "../../operations/AutoMovieGeometryWorldSurfaceHeightOperations";
import { PLANTING_RECORD_BYTES } from "../planting-budget/PLANTING_RECORD_BYTES";
import { SALT_PLACE_GROW } from "../planting-salts/SALT_PLACE_GROW";
import { SALT_PLACE_SCALE } from "../planting-salts/SALT_PLACE_SCALE";
import { SALT_PLACE_X } from "../planting-salts/SALT_PLACE_X";
import { SALT_PLACE_YAW } from "../planting-salts/SALT_PLACE_YAW";
import { SALT_PLACE_Z } from "../planting-salts/SALT_PLACE_Z";
import { POISSON_CANDIDATES } from "../poisson-disk/POISSON_CANDIDATES";
import { growPoissonDisk } from "../poisson-disk/growPoissonDisk";
import { preparePoissonGrid } from "../poisson-disk/preparePoissonGrid";
import { PROGRAM_HEAP_BYTES } from "../program-memory/PROGRAM_HEAP_BYTES";
const boundWorldPoints = SharedWorldSurfaceHeight.boundWorldPoints;
import { between } from "./between";
import { plantingYaw } from "./plantingYaw";

const seededValue = AutoMovieGeometryMath.seededValue;

/**
 * Generate seeded full-TRS members in authored slot order, counting the slots
 * that found no place.
 *
 * Members are thrown anywhere in the region while places are easily found, which
 * spreads a loose bed evenly. The rest grow from the members that stand, until
 * all have a place or none is found beside any of them. Members past those that a
 * program holds find none either.
 */
export function arrangePlantingCluster(
  cluster: IAutoMoviePlantingCluster,
): IAutoMoviePlantingArrangement {
  const { seed, anchor, extent, minSpacing, scale } = cluster;
  const count: number = Math.min(
    cluster.count,
    Math.floor(PROGRAM_HEAP_BYTES / PLANTING_RECORD_BYTES),
  );
  const min: IAutoMovieVector2 = {
    x: anchor.x - extent.x,
    y: anchor.z - extent.z,
  };
  const max: IAutoMovieVector2 = {
    x: anchor.x + extent.x,
    y: anchor.z + extent.z,
  };
  const places: IAutoMovieVector2[] = [];
  const throwAt = (slot: number, attempt: number): IAutoMovieVector2 => ({
    x: anchor.x + (2 * seededValue(seed, slot, attempt, SALT_PLACE_X) - 1) * extent.x,
    y: anchor.z + (2 * seededValue(seed, slot, attempt, SALT_PLACE_Z) - 1) * extent.z,
  });
  if (minSpacing === 0)
    for (let slot: number = 0; slot < count; ++slot)
      places.push(throwAt(slot, 0));
  else {
    const grid = preparePoissonGrid({
      min,
      max,
      distance: minSpacing,
      dense: false,
    });
    let found: boolean = true;
    for (let slot: number = 0; slot < count && found; ++slot) {
      found = false;
      for (
        let attempt: number = 0;
        attempt < POISSON_CANDIDATES && !found;
        ++attempt
      ) {
        const place: IAutoMovieVector2 = throwAt(slot, attempt);
        found = grid.free(place, places);
        if (!found) continue;
        grid.add(place, slot);
        places.push(place);
      }
    }
    let drawn: number = 0;
    if (!found)
      growPoissonDisk({
        min, max, distance: minSpacing, points: places, count,
        draw: () => seededValue(seed, drawn++, SALT_PLACE_GROW),
      });
  }
  const placements: IAutoMoviePlantingPlacement[] = places.map(
    ({ x, y: z }, slot) => {
      const size = (axis: "x" | "y" | "z", salt: number): number =>
        between(
          scale.min[axis],
          scale.max[axis],
          seededValue(seed, slot, SALT_PLACE_SCALE, salt),
        );
      return {
        id: `${cluster.id}#${slot}`,
        slot,
        translation: { x, y: anchor.y, z },
        rotation: plantingYaw(
          seededValue(seed, slot, SALT_PLACE_YAW),
          cluster.yawJitter,
        ),
        scale: { x: size("x", 0), y: size("y", 1), z: size("z", 2) },
      };
    },
  );
  return {
    cluster: cluster.id,
    domain: cluster.domain,
    placements,
    rejected: cluster.count - placements.length,
    bounds: boundWorldPoints(
      placements.map(
        (placement: IAutoMoviePlantingPlacement): IAutoMovieVector3 =>
          placement.translation,
      ),
    ),
  };
}
