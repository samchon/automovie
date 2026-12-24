import type {
  IAutoMovieEuler,
  IAutoMoviePopulationMembers,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { stableInterpolate } from "./stableInterpolate";

const seededValue = AutoMovieGeometryMath.seededValue;
const identity = AutoMovieGeometryQuaternion.identity;
const prepareFromEuler = AutoMovieGeometryQuaternion.prepareFromEuler;

/**
 * Prepare the seeded XYZ Euler offset applied after the heading of the population, or
 * identity, by slot.
 */
export function prepareSeededInstanceRotation(
  population: Pick<IAutoMoviePopulationMembers, "seed" | "variation">,
): (slot: number) => IAutoMovieQuaternion {
  const ranges: IAutoMoviePopulationMembers["variation"]["rotationDeg"] =
    population.variation.rotationDeg;
  if (ranges === undefined) return identity;
  const fromEuler: (euler: IAutoMovieEuler) => IAutoMovieQuaternion =
    prepareFromEuler();
  return (slot: number): IAutoMovieQuaternion =>
    fromEuler({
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
      order: "XYZ",
    });
}
