/**
 * Prepare the gradients of one dihedral bend's angle with respect to its four
 * particles, three components each in `[x0, x1, x2, x3]` order, or null when
 * the bend is not well formed.
 *
 * Bridson, Marino and Fedkiw's 2003 gradients (section 4), as Müller's "Strain
 * based dynamics" (appendix A) writes them and Jolt Physics (MIT),
 * `SoftBodyMotionProperties::ApplyDihedralBendConstraints`, computes them: with
 * e = x1 - x0 and the normals n1 = (x2 - x0) x (x2 - x1) and n2 = (x3 - x1) x
 * (x3 - x0), each divided by its squared length, grad2 = |e| n1, grad3 = |e|
 * n2, grad0 = ((x2 - x1) . e n1 + (x3 - x1) . e n2) / |e|, and grad1 = -grad0 -
 * grad2 - grad3, since the gradients sum to zero. An edge shorter than 1e-6 m,
 * or normals whose squared lengths multiply to under 1e-24 m^8, is degenerate
 * at Jolt's thresholds. The sweep that projects the bend and the held loads that
 * read its force share this one function, so both see the same gradient.
 */
export function prepareSoftBodyDihedralGradient(
  x0: number,
  x1: number,
  x2: number,
  x3: number,
): (
  values: ArrayLike<number>,
  out?: Float64Array<ArrayBufferLike>,
) => ArrayLike<number> | null {
  const p0: number = x0 * 3;
  const p1: number = x1 * 3;
  const p2: number = x2 * 3;
  const p3: number = x3 * 3;
  return (
    values: ArrayLike<number>,
    out?: Float64Array<ArrayBufferLike>,
  ): ArrayLike<number> | null => {
    const ex: number = values[p1] - values[p0];
    const ey: number = values[p1 + 1] - values[p0 + 1];
    const ez: number = values[p1 + 2] - values[p0 + 2];
    const length: number = Math.sqrt(ex * ex + ey * ey + ez * ez);
    if (length < 1e-6) return null;

    // x2 - x1, x3 - x1, x2 - x0 and x3 - x0.
    const px: number = values[p2] - values[p1];
    const py: number = values[p2 + 1] - values[p1 + 1];
    const pz: number = values[p2 + 2] - values[p1 + 2];
    const qx: number = values[p3] - values[p1];
    const qy: number = values[p3 + 1] - values[p1 + 1];
    const qz: number = values[p3 + 2] - values[p1 + 2];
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
    if (n1Squared * n2Squared < 1e-24) return null;

    n1x /= n1Squared;
    n1y /= n1Squared;
    n1z /= n1Squared;
    n2x /= n2Squared;
    n2y /= n2Squared;
    n2z /= n2Squared;
    const along1: number = (px * ex + py * ey + pz * ez) / length;
    const along2: number = (qx * ex + qy * ey + qz * ez) / length;
    const g0x: number = along1 * n1x + along2 * n2x;
    const g0y: number = along1 * n1y + along2 * n2y;
    const g0z: number = along1 * n1z + along2 * n2z;
    const g2x: number = length * n1x;
    const g2y: number = length * n1y;
    const g2z: number = length * n1z;
    const g3x: number = length * n2x;
    const g3y: number = length * n2y;
    const g3z: number = length * n2z;
    if (out !== undefined) {
      out[0] = g0x;
      out[1] = g0y;
      out[2] = g0z;
      out[3] = -g0x - g2x - g3x;
      out[4] = -g0y - g2y - g3y;
      out[5] = -g0z - g2z - g3z;
      out[6] = g2x;
      out[7] = g2y;
      out[8] = g2z;
      out[9] = g3x;
      out[10] = g3y;
      out[11] = g3z;
      return out;
    }
    return [
      g0x,
      g0y,
      g0z,
      -g0x - g2x - g3x,
      -g0y - g2y - g3y,
      -g0z - g2z - g3z,
      g2x,
      g2y,
      g2z,
      g3x,
      g3y,
      g3z,
    ];
  };
}
