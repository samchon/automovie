import { AutoMovieHumanoidBone, IAutoMovieVector3 } from "@automovie/interface";
import { DEFAULT_SEGMENT_MASS_FRACTION } from "./DEFAULT_SEGMENT_MASS_FRACTION";
import { SEGMENT_MASS_FRACTION } from "./SEGMENT_MASS_FRACTION";

/*
 * Compute a weighted mean of resolved joint world positions using the fixed
 * segment table and0.2 fallback.
 *
 * One pass accumulates mass and XYZ without an intermediate segment array.
 *
 * This proximal-joint approximation is not a measured anatomical mass
 * distribution; positive resolved mass is a sampling premise.
 *
 * Output is a model/world-unit point and omitted table bones use the fixed
 * fallback.
 *
 * R resolved bones cost O(R) arithmetic and constant accumulators.
 *
 * Table weights are shared, but positions/mass sums are recomputed for each
 * sampled pose.
 *
 * Only a fresh point returns; resolved maps and source rig are not retained.
 */
export function weightedCenterOfMass(
  resolved: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieVector3>,
): IAutoMovieVector3 {
  let mass: number = 0;
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  for (const [bone, position] of resolved) {
    const weight: number =
      SEGMENT_MASS_FRACTION[bone] ?? DEFAULT_SEGMENT_MASS_FRACTION;
    mass += weight;
    x += weight * position.x;
    y += weight * position.y;
    z += weight * position.z;
  }
  return { x: x / mass, y: y / mass, z: z / mass };
}
