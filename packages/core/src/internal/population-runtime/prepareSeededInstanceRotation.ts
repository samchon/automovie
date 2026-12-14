import type {
  IAutoMovieEuler,
  IAutoMovieInstanceSetPlacement,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import { identity } from "../rotation/quaternion/identity";
import { prepareFromEuler } from "../rotation/quaternion/prepareFromEuler";
import { stableInterpolate } from "./stableInterpolate";

/**
 * Prepare the seeded XYZ Euler offset applied after the set heading, or
 * identity, by slot.
 */
export function prepareSeededInstanceRotation(
  instanceSet: IAutoMovieInstanceSetPlacement,
): (slot: number) => IAutoMovieQuaternion {
  const ranges: IAutoMovieInstanceSetPlacement["variation"]["rotationDeg"] =
    instanceSet.variation.rotationDeg;
  if (ranges === undefined) return identity;
  const fromEuler: (euler: IAutoMovieEuler) => IAutoMovieQuaternion =
    prepareFromEuler();
  return (slot: number): IAutoMovieQuaternion =>
    fromEuler({
      x: stableInterpolate(
        ranges.x.min,
        ranges.x.max,
        seededValue(instanceSet.seed, slot, 0x726f7478),
      ),
      y: stableInterpolate(
        ranges.y.min,
        ranges.y.max,
        seededValue(instanceSet.seed, slot, 0x726f7479),
      ),
      z: stableInterpolate(
        ranges.z.min,
        ranges.z.max,
        seededValue(instanceSet.seed, slot, 0x726f747a),
      ),
      order: "XYZ",
    });
}
