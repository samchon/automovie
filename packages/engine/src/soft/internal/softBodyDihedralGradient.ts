/*
 * Write the gradients of one dihedral bend's angle with respect to its four
 * particles into `gradient`, three components each in `[x0, x1, x2, x3]`
 * order, and report whether the bend is well formed.
 *
 * Bridson, Marino and Fedkiw's 2003 gradients (section 4), as Müller's "Strain
 * based dynamics" (appendix A) writes them and Jolt Physics (MIT),
 * `SoftBodyMotionProperties::ApplyDihedralBendConstraints`, computes them: with
 * e = x1 - x0 and the normals n1 = (x2 - x0) x (x2 - x1) and n2 = (x3 - x1) x
 * (x3 - x0), each divided by its squared length, grad2 = |e| n1, grad3 = |e|
 * n2, grad0 = ((x2 - x1) . e n1 + (x3 - x1) . e n2) / |e|, and grad1 = -grad0 -
 * grad2 - grad3, since the gradients sum to zero. An edge shorter than 1e-6 m,
 * or normals whose squared lengths multiply to under 1e-24 m^8, is degenerate
 * at Jolt's thresholds: the result is false and `gradient` is left partly
 * written. The sweep that projects the bend and the held loads that read its
 * force share this one function, so both see the same gradient.
 */
export function softBodyDihedralGradient(
  values: ArrayLike<number>,
  x0: number,
  x1: number,
  x2: number,
  x3: number,
  gradient: Float64Array<ArrayBufferLike>,
): boolean {
  const ex: number = values[x1 * 3] - values[x0 * 3];
  const ey: number = values[x1 * 3 + 1] - values[x0 * 3 + 1];
  const ez: number = values[x1 * 3 + 2] - values[x0 * 3 + 2];
  const length: number = Math.sqrt(ex * ex + ey * ey + ez * ez);
  if (length < 1e-6) return false;

  // x2 - x1, x3 - x1, x2 - x0 and x3 - x0.
  const px: number = values[x2 * 3] - values[x1 * 3];
  const py: number = values[x2 * 3 + 1] - values[x1 * 3 + 1];
  const pz: number = values[x2 * 3 + 2] - values[x1 * 3 + 2];
  const qx: number = values[x3 * 3] - values[x1 * 3];
  const qy: number = values[x3 * 3 + 1] - values[x1 * 3 + 1];
  const qz: number = values[x3 * 3 + 2] - values[x1 * 3 + 2];
  const ax: number = px + ex;
  const ay: number = py + ey;
  const az: number = pz + ez;
  const bx: number = qx + ex;
  const by: number = qy + ey;
  const bz: number = qz + ez;
  let n1x: number = ay * pz - az * py;
  let n1y: number = az * px - ax * pz;
  let n1z: number = ax * py - ay * px;
  let n2x: number = qy * bz - qz * by;
  let n2y: number = qz * bx - qx * bz;
  let n2z: number = qx * by - qy * bx;
  const n1Squared: number = n1x * n1x + n1y * n1y + n1z * n1z;
  const n2Squared: number = n2x * n2x + n2y * n2y + n2z * n2z;
  if (n1Squared * n2Squared < 1e-24) return false;

  n1x /= n1Squared;
  n1y /= n1Squared;
  n1z /= n1Squared;
  n2x /= n2Squared;
  n2y /= n2Squared;
  n2z /= n2Squared;
  const along1: number = (px * ex + py * ey + pz * ez) / length;
  const along2: number = (qx * ex + qy * ey + qz * ez) / length;
  gradient[0] = along1 * n1x + along2 * n2x;
  gradient[1] = along1 * n1y + along2 * n2y;
  gradient[2] = along1 * n1z + along2 * n2z;
  gradient[6] = length * n1x;
  gradient[7] = length * n1y;
  gradient[8] = length * n1z;
  gradient[9] = length * n2x;
  gradient[10] = length * n2y;
  gradient[11] = length * n2z;
  for (let axis: number = 0; axis < 3; ++axis)
    gradient[3 + axis] =
      -gradient[axis] - gradient[6 + axis] - gradient[9 + axis];
  return true;
}
