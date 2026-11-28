import {
  IAutoMoviePlantingArrangement,
  IAutoMoviePlantingCluster,
  IAutoMoviePlantingPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { builtPointBounds } from "../../architecture/internal/builtPointBounds";
import { seededValue } from "../../math/internal/seededValue";
import { plantingYaw } from "./plantingYaw";

/*
 * Generate seeded full-TRS members in authored slot order, counting slots
 * rejected after their attempt limit. A minSpacing grid tests nearby accepted
 * positions; returned bounds enclose placement origins, not scaled plant
 * geometry. Production planting validation consumes the arrangement.
 */
export function arrangePlantingCluster(
  cluster: IAutoMoviePlantingCluster,
): IAutoMoviePlantingArrangement {
  const placements: IAutoMoviePlantingPlacement[] = [];
  const spacing: number = cluster.minSpacing * cluster.minSpacing;
  // With no spacing rule nothing can ever be refused, so no index is built and
  // no neighbourhood is walked: `dx² + dz² < 0` has no solutions.
  const occupied: Map<
    string,
    IArrangePlantingClusterOccupiedEntryItem[]
  > | null =
    cluster.minSpacing > 0
      ? new Map<string, { x: number; z: number }[]>()
      : null;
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
        (2 * seededValue(cluster.seed, slot, attempt, SALT_PLACE_X) - 1) *
          cluster.extent.x;
      const z: number =
        cluster.anchor.z +
        (2 * seededValue(cluster.seed, slot, attempt, SALT_PLACE_Z) - 1) *
          cluster.extent.z;
      if (
        occupied !== null &&
        crowded(occupied, cluster.minSpacing, spacing, x, z)
      )
        continue;
      placed = true;
      if (occupied !== null) {
        const [cx, cz]: [number, number] = cell(cluster.minSpacing, x, z);
        const key: string = `${cx},${cz}`;
        const bucket: IArrangePlantingClusterBucketItem[] | undefined =
          occupied.get(key);
        if (bucket === undefined) occupied.set(key, [{ x, z }]);
        else bucket.push({ x, z });
      }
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
    bounds: builtPointBounds(
      placements.map(
        (placement: IAutoMoviePlantingPlacement): IAutoMovieVector3 =>
          placement.translation,
      ),
    ),
  };
}

const SALT_PLACE_X: number = 0x706c6378;

const SALT_PLACE_Z: number = 0x706c637a;

const SALT_PLACE_YAW: number = 0x79617700;

const SALT_PLACE_SCALE: number = 0x73636c00;

/*
 * The uniform-grid key one ground position falls in.
 *
 * The neighbourhood walk offsets the two integer indices rather than the two
 * coordinates: `floor((x + side)/side)` and `floor(x/side) + 1` are the same
 * rational number and not always the same double, and a neighbourhood that
 * misses a cell is a spacing rule that silently stops holding.
 */
function cell(side: number, x: number, z: number): [number, number] {
  return [Math.floor(x / side), Math.floor(z / side)];
}

/*
 * Whether an accepted member already stands closer than the minimum spacing.
 *
 * The grid side is the spacing itself, so a member within that distance can
 * only be in the candidate's own cell or one of the eight around it. Walking
 * those nine answers exactly what walking every member would under
 * representable-grid premises; visited bucket populations determine the cost,
 * which can grow with the size of an ungated or numerically degenerate bed.
 */
function crowded(
  occupied: Map<string, ICrowdedOccupiedEntryItem[]>,
  side: number,
  spacing: number,
  x: number,
  z: number,
): boolean {
  const [cx, cz]: [number, number] = cell(side, x, z);
  for (let dx: number = -1; dx <= 1; ++dx)
    for (let dz: number = -1; dz <= 1; ++dz) {
      const bucket: ICrowdedBucketItem[] | undefined = occupied.get(
        `${cx + dx},${cz + dz}`,
      );
      if (bucket === undefined) continue;
      for (const other of bucket) {
        const ox: number = other.x - x;
        const oz: number = other.z - z;
        if (ox * ox + oz * oz < spacing) return true;
      }
    }
  return false;
}

/*
 * One sample mapped into `[min, max]`.
 */
function between(min: number, max: number, sample: number): number {
  return min + (max - min) * sample;
}

interface IArrangePlantingClusterOccupiedEntryItem {
  x: number;
  z: number;
}

interface IArrangePlantingClusterBucketItem {
  x: number;
  z: number;
}

interface ICrowdedOccupiedEntryItem {
  x: number;
  z: number;
}

interface ICrowdedBucketItem {
  x: number;
  z: number;
}
