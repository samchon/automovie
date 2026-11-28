import { softBodyDihedralAngle } from "./softBodyDihedralAngle";
import { softBodyDihedralGradient } from "./softBodyDihedralGradient";

/*
 * Run one sweep of compliant dihedral bends over a sheet, in place, each with
 * its own Lagrange multiplier (XPBD: Macklin, Müller and Chentanez 2016, MIG
 * 2016, equations 18 and 17), in the fixed order `softBodyDihedralBends`
 * lists them.
 *
 * Ported from Jolt Physics (MIT), `SoftBodyMotionProperties.cpp`,
 * `ApplyDihedralBendConstraints`. The constraint is C = theta - theta0, the
 * signed angle between the bend's two triangles (`softBodyDihedralAngle`) less
 * its rest angle, wrapped into [-pi, pi], with the gradients of
 * `softBodyDihedralGradient`. Jolt resets its multipliers every substep; here,
 * as in `solveSoftBodyCompliantSweep`, the step's sweeps accumulate one
 * multiplier per bend: dlambda = (-C - alpha~ lambda) / (sum_i w_i |grad_i|^2
 * + alpha~), alpha~ = alpha / dt^2, and particle i moves by w_i dlambda
 * grad_i. At zero multiplier this is Jolt's projection. A degenerate edge, a
 * degenerate triangle or a vanishing denominator skips the bend, at Jolt's
 * thresholds.
 */
export function solveSoftBodyDihedralSweep(
  predicted: Float64Array<ArrayBufferLike>,
  inverseMass: Float64Array<ArrayBufferLike>,
  bends: Int32Array<ArrayBufferLike>,
  restAngle: Float64Array<ArrayBufferLike>,
  compliance: number,
  lambda: Float64Array<ArrayBufferLike>,
  dt: number,
): void {
  const tilde: number = compliance / (dt * dt);
  const gradient: Float64Array<ArrayBuffer> = new Float64Array(12);
  for (let at: number = 0; at < restAngle.length; ++at) {
    const x0: number = bends[at * 4];
    const x1: number = bends[at * 4 + 1];
    const x2: number = bends[at * 4 + 2];
    const x3: number = bends[at * 4 + 3];
    if (!softBodyDihedralGradient(predicted, x0, x1, x2, x3, gradient))
      continue;

    let c: number =
      softBodyDihedralAngle(predicted, x0, x1, x2, x3) - restAngle[at];
    if (c > Math.PI) c -= 2 * Math.PI;
    else if (c < -Math.PI) c += 2 * Math.PI;

    const vertices: readonly number[] = [x0, x1, x2, x3];
    let denominator: number = tilde;
    for (let k: number = 0; k < 4; ++k)
      denominator +=
        inverseMass[vertices[k]!] *
        (gradient[k * 3] * gradient[k * 3] +
          gradient[k * 3 + 1] * gradient[k * 3 + 1] +
          gradient[k * 3 + 2] * gradient[k * 3 + 2]);
    if (denominator < 1e-12) continue;
    const delta: number = (-c - tilde * lambda[at]) / denominator;
    lambda[at] += delta;
    for (let k: number = 0; k < 4; ++k) {
      const share: number = inverseMass[vertices[k]!] * delta;
      for (let axis: number = 0; axis < 3; ++axis)
        predicted[vertices[k]! * 3 + axis] += share * gradient[k * 3 + axis];
    }
  }
}
