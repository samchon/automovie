import type {
  IAutoMoviePopulationMembers,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { turnXYZ } from "../rotation/quaternion";
import { stableInterpolate } from "./stableInterpolate";

const seededValue = AutoMovieGeometryMath.seededValue;
const identity = AutoMovieGeometryQuaternion.identity;

/**
 * Prepare the seeded turns about X, Y and Z applied after the heading of the population, or
 * identity, by slot.
 */
export function prepareSeededInstanceRotation(
  population: Pick<IAutoMoviePopulationMembers, "seed" | "variation">,
): (slot: number) => IAutoMovieQuaternion {
  const ranges: IAutoMoviePopulationMembers["variation"]["rotationDeg"] =
    population.variation.rotationDeg;
  if (ranges === undefined) return identity;
  return (slot: number): IAutoMovieQuaternion =>
    turnXYZ({
      x: stableInterpolate(
        ranges.x.min,
        ranges.x.max,
        seededValue(population.seed, slot, 0x726f7478),
      ),
      y: stableInterpolate(
        ranges.y.min,
        ranges.y.max,
        seededValue(population.seed, slot, 0x726f7479),
      ),
      z: stableInterpolate(
        ranges.z.min,
        ranges.z.max,
        seededValue(population.seed, slot, 0x726f747a),
      ),
    });
}
