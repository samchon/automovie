import { prepareSoftBodyDihedralAngle } from "./prepareSoftBodyDihedralAngle";
import { prepareSoftBodyDihedralGradient } from "./prepareSoftBodyDihedralGradient";

/**
 * Prepare the sweep of compliant dihedral bends over a sheet, in place, each
 * with its own Lagrange multiplier (XPBD: Macklin, Müller and Chentanez 2016, MIG
 * 2016, equations 18 and 17), in the fixed order `softBodyDihedralBends`
 * lists them.
 *
 * Ported from Jolt Physics (MIT), `SoftBodyMotionProperties.cpp`,
 * `ApplyDihedralBendConstraints`. The constraint is C = theta - theta0, the
 * signed angle between the bend's two triangles (`softBodyDihedralAngle`) less
 * its rest angle, wrapped into [-pi, pi], with the gradients of
 * `softBodyDihedralGradient`. Jolt resets its multipliers every substep; here,
 * as in `prepareSolveSoftBodyCompliantSweep`, the step's sweeps accumulate one
 * multiplier per bend: dlambda = (-C - alpha~ lambda) / (sum_i w_i |grad_i|^2
 * + alpha~), alpha~ = alpha / dt^2, and particle i moves by w_i dlambda
 * grad_i. At zero multiplier this is Jolt's projection. A degenerate edge, a
 * degenerate triangle or a vanishing denominator skips the bend, at Jolt's
 * thresholds.
 */
export function prepareSolveSoftBodyDihedralSweep(
  bends: Int32Array<ArrayBufferLike>,
  restAngle: Float64Array<ArrayBufferLike>,
  compliance: number,
  dt: number,
): (
  predicted: Float64Array<ArrayBufferLike>,
  inverseMass: Float64Array<ArrayBufferLike>,
  lambda: Float64Array<ArrayBufferLike>,
) => void {
  const tilde: number = compliance / (dt * dt);
  const folds: IFold[] = [];
  for (let at: number = 0; at < restAngle.length; ++at) {
    const x0: number = bends[at * 4];
    const x1: number = bends[at * 4 + 1];
    const x2: number = bends[at * 4 + 2];
    const x3: number = bends[at * 4 + 3];
    folds.push({
      vertices: [x0, x1, x2, x3].map((particle, index) => ({
        particle,
        position: particle * 3,
        gradient: index * 3,
      })),
      rest: restAngle[at],
      angle: prepareSoftBodyDihedralAngle(x0, x1, x2, x3),
      gradient: prepareSoftBodyDihedralGradient(x0, x1, x2, x3),
    });
  }
  return (
    predicted: Float64Array<ArrayBufferLike>,
    inverseMass: Float64Array<ArrayBufferLike>,
    lambda: Float64Array<ArrayBufferLike>,
  ): void => {
    for (const [at, fold] of folds.entries()) {
      const gradient: readonly number[] | null = fold.gradient(predicted);
      if (gradient === null) continue;

      let c: number = fold.angle(predicted) - fold.rest;
      if (c > Math.PI) c -= 2 * Math.PI;
      else if (c < -Math.PI) c += 2 * Math.PI;

      let denominator: number = tilde;
      for (const { particle, gradient: index } of fold.vertices)
        denominator +=
          inverseMass[particle] *
          (gradient[index]! * gradient[index]! +
            gradient[index + 1]! * gradient[index + 1]! +
            gradient[index + 2]! * gradient[index + 2]!);
      if (denominator < 1e-12) continue;
      const delta: number = (-c - tilde * lambda[at]) / denominator;
      lambda[at] += delta;
      for (const { particle, position, gradient: index } of fold.vertices) {
        const share: number = inverseMass[particle] * delta;
        for (let axis: number = 0; axis < 3; ++axis)
          predicted[position + axis] += share * gradient[index + axis]!;
      }
    }
  };
}

/**
 * One prepared bend.
 */
interface IFold {
  /**
   * Its four particles, the shared edge first.
   */
  vertices: readonly { particle: number; position: number; gradient: number }[];

  /**
   * Its rest angle, radians.
   */
  rest: number;

  /**
   * Its angle at given positions, radians.
   */
  angle: (values: ArrayLike<number>) => number;

  /**
   * Its angle's gradients at given positions; null when it is degenerate.
   */
  gradient: (values: ArrayLike<number>) => readonly number[] | null;
}
