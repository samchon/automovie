import { writeSineCosine } from "../../binary64/binary64Operations";
import { secondKind } from "./secondKind";

const SC_BUFFER: Float64Array = new Float64Array(2);
const ERRTOL_RF: number = 0.0025;
const ERRTOL_RD: number = 0.0015;
const MAX_ITERATIONS: number = 32;

/**
 * Compute the incomplete elliptic integral of the second kind
 * `E(phi, m) = integral_0^phi sqrt(1 - m sin^2(t)) dt` for `phi` in `[-pi/2, pi/2]`
 * and parameter `m` in `[0, 1]`.
 *
 * Uses Carlson's symmetric elliptic integrals `R_F` and `R_D` (DLMF 19.25.9),
 * converging quadratically in 4 to 6 square-root iterations across all
 * eccentricities without adaptive quadrature.
 *
 * @reference B. C. Carlson (1995), "Numerical computation of real or complex
 *   elliptic integrals", Numerical Algorithms 10, 13-26.
 */
export function incompleteSecondKind(phi: number, m: number): number {
  if (m < 0 || m > 1)
    throw new RangeError(`incompleteSecondKind: m ${m} outside [0, 1]`);
  if (phi === 0) return 0;
  if (phi < 0) return -incompleteSecondKind(-phi, m);
  if (m === 0) return phi;
  if (phi >= Math.PI / 2) {
    if (phi === Math.PI / 2) return secondKind(m);
    throw new RangeError(`incompleteSecondKind: phi ${phi} exceeds pi/2`);
  }
  writeSineCosine(phi, SC_BUFFER, 0);
  const s: number = SC_BUFFER[0]!;
  const c: number = SC_BUFFER[1]!;
  if (m === 1) return s;
  const s2: number = s * s;
  const c2: number = c * c;
  // c^2 + (1 - m) * s^2 avoids catastrophic cancellation when m is near 1 and s is near 1.
  const y: number = c2 + (1 - m) * s2;
  return s * carlsonRf(c2, y, 1) - ((m * s * s2) / 3) * carlsonRd(c2, y, 1);
}

/** Carlson symmetric elliptic integral of the first kind `R_F(x, y, z)`. */
function carlsonRf(x: number, y: number, z: number): number {
  let x0: number = x;
  let y0: number = y;
  let z0: number = z;
  for (let i: number = 0; i < MAX_ITERATIONS; ++i) {
    const sx: number = Math.sqrt(x0);
    const sy: number = Math.sqrt(y0);
    const sz: number = Math.sqrt(z0);
    const lam: number = sx * sy + sy * sz + sz * sx;
    x0 = 0.25 * (x0 + lam);
    y0 = 0.25 * (y0 + lam);
    z0 = 0.25 * (z0 + lam);
    const ave: number = (x0 + y0 + z0) / 3;
    const dx: number = (ave - x0) / ave;
    const dy: number = (ave - y0) / ave;
    const dz: number = (ave - z0) / ave;
    if (Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) <= ERRTOL_RF) {
      const e2: number = dx * dy - dz * dz;
      const e3: number = dx * dy * dz;
      return (
        (1 +
          (-1 / 10 + (1 / 24) * e2 - (3 / 44) * e3) * e2 +
          (1 / 14) * e3) /
        Math.sqrt(ave)
      );
    }
  }
  const ave: number = (x0 + y0 + z0) / 3;
  return 1 / Math.sqrt(ave);
}

/** Carlson symmetric elliptic integral of the second kind `R_D(x, y, z)`. */
function carlsonRd(x: number, y: number, z: number): number {
  let x0: number = x;
  let y0: number = y;
  let z0: number = z;
  let sum: number = 0;
  let fac: number = 1;
  for (let i: number = 0; i < MAX_ITERATIONS; ++i) {
    const sx: number = Math.sqrt(x0);
    const sy: number = Math.sqrt(y0);
    const sz: number = Math.sqrt(z0);
    const lam: number = sx * sy + sy * sz + sz * sx;
    sum += fac / (sz * (z0 + lam));
    fac *= 0.25;
    x0 = 0.25 * (x0 + lam);
    y0 = 0.25 * (y0 + lam);
    z0 = 0.25 * (z0 + lam);
    const ave: number = 0.2 * (x0 + y0 + 3 * z0);
    const dx: number = (ave - x0) / ave;
    const dy: number = (ave - y0) / ave;
    const dz: number = -(dx + dy) / 3;
    if (Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) <= ERRTOL_RD) {
      const ea: number = dx * dy;
      const eb: number = dz * dz;
      const ec: number = ea - eb;
      const ed: number = ea - 6 * eb;
      const ef: number = ed + ec + ec;
      const poly: number =
        1 +
        ed * (-3 / 14 + (9 / 88) * ed - (9 / 52) * dz * ef) +
        dz * ((1 / 6) * ef + dz * (-(3 / 22) * ec + (3 / 26) * dz * ea));
      return 3 * sum + (fac * poly) / (ave * Math.sqrt(ave));
    }
  }
  const ave: number = 0.2 * (x0 + y0 + 3 * z0);
  return 3 * sum + fac / (ave * Math.sqrt(ave));
}
