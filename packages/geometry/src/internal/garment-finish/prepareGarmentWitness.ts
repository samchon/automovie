import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";
import { needsExactSurfaceWeights } from "../surface-tree/needsExactSurfaceWeights";
import { surfaceProjectionError } from "../surface-tree/surfaceProjectionError";
import { withinSurfaceRadius } from "../surface-tree/withinSurfaceRadius";
import { writeSurfaceWeights } from "../surface-tree/writeSurfaceWeights";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
import { exactTriangleWitness } from "../triangle-geometry/exactTriangleWitness";
import { writeTriangleProjection } from "../triangle-geometry/writeTriangleProjection";

/**
 * Measure the point's separation from the solved face. Return zero if the
 * pair cannot constrain a bend or has no side. Keep barycentric weights
 * and the unit direction in caller-owned storage for the next projection.
 */
export function prepareGarmentWitness(
  weights: Float64Array,
  normal: Float64Array,
): (
  flat: Float64Array, v: number, a: number, b: number, c: number, near: number, far: number,
  incident: boolean,
) => number {
  const values: number[] = [];
  const grid: bigint[] = [];
  return (flat, v, a, b, c, near, far, incident) => {
    const x = flat[v]!, y = flat[v + 1]!, z = flat[v + 2]!;
    const ax = flat[a]!, ay = flat[a + 1]!, az = flat[a + 2]!;
    const bx = flat[b]!, by = flat[b + 1]!, bz = flat[b + 2]!;
    const cx = flat[c]!, cy = flat[c + 1]!, cz = flat[c + 2]!;
    const squared = closestPointOnTriangle(
      x, y, z, ax, ay, az, bx, by, bz, cx, cy, cz, weights,
    );
    const error = surfaceProjectionError(
      x - ax, y - ay, z - az, bx - ax, by - ay, bz - az, cx - ax, cy - ay, cz - az, weights,
    );
    const far2 = far * far;
    const near2 = near * near;
    const allowance = error + 4 * Number.EPSILON * Math.max(squared, far2) + Number.MIN_VALUE;
    if (squared - allowance > far2) return 0;
    if (squared + allowance < far2 && Math.abs(squared - near2) > allowance &&
        !needsExactSurfaceWeights(squared, error, weights[0]!, weights[1]!, weights[2]!)) {
      if (incident && squared <= near2 &&
          (weights[0] === 0 || weights[1] === 0 || weights[2] === 0)) return 0;
      const distance = Math.sqrt(squared);
      for (let k = 0; k < 3; ++k) {
        const origin = flat[a + k]!;
        normal[k] = ((flat[v + k]! - origin) - weights[1]! * (flat[b + k]! - origin) -
          weights[2]! * (flat[c + k]! - origin)) / distance;
      }
      return distance;
    }
    // Subtract in the witness grid before rounding. At a large translation
    // the rounded world projection can coincide with the query point.
    const witness = exactTriangleWitness(flat, a, b, c, x, y, z, values, grid);
    if (witness.residual === 0n || (far < Infinity && !withinSurfaceRadius(witness, far, false)))
      return 0;
    if (incident &&
        (witness.s === 0n || witness.t === 0n || witness.s + witness.t === witness.divisor) &&
        (near === Infinity || withinSurfaceRadius(witness, near))) return 0;
    writeSurfaceWeights(witness, weights);
    const distance = writeTriangleProjection(witness, grid);
    const { divisor, s, t } = witness;
    for (let k = 0; k < 3; ++k) {
      normal[k] = roundMotionKeyFraction({
        numerator: divisor * grid[k]! - s * grid[3 + k]! - t * grid[6 + k]!,
        denominator: divisor * grid[9]!,
      }) / distance;
    }
    return distance;
  };
}
