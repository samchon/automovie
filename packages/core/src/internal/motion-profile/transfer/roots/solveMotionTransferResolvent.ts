// Solve resolvent equation of corresponding Quartic equation
// The input x must be of length 3
// Number of zeros are returned
export function solveMotionTransferResolvent(
  x: number[],
  a: number,
  b: number,
  c: number,
): number {
  const cos120 = -0.50;
  const sin120 = 0.8660254037844386;

  a /= 3;
  const a2 = a * a;
  let q = a2 - b / 3;
  const r = (a * (2 * a2 - b) + c) / 2;
  const r2 = r * r;
  const q3 = q * q * q;

  if (r2 < q3) {
    const qsqrt = Math.sqrt(q);
    const t = Math.min(Math.max(r / (q * qsqrt), -1.0), 1.0);
    q = -2 * qsqrt;

    const theta = Math.acos(t) / 3;
    const ux = Math.cos(theta) * q;
    const uyi = Math.sin(theta) * q;
    x[0] = ux - a;
    x[1] = ux * cos120 - uyi * sin120 - a;
    x[2] = ux * cos120 + uyi * sin120 - a;
    return 3;

  } else {
    let A = -Math.cbrt(Math.abs(r) + Math.sqrt(r2 - q3));
    if (r < 0.0) {
      A = -A;
    }
    const B = (0.0 === A ? 0.0 : q / A);

    x[0] = (A + B) - a;
    x[1] = -(A + B) / 2 - a;
    x[2] = Math.sqrt(3) * (A - B) / 2;
    if (Math.abs(x[2]) < Number.EPSILON) {
      x[2] = x[1];
      return 2;
    }

    return 1;
  }
}
