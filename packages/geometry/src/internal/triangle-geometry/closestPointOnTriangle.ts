import { segmentShare } from "../segment-geometry/segmentShare";

/**
 * The point of triangle ABC nearest P, read without allocating (Ericson 2005,
 * section 5.1.5, `ClosestPtPointTriangle`). A triangle of no area is read as
 * the nearest of its edges AB, BC and AC, the first on a tie.
 *
 * @param weights Receives the barycentric weights of A, B and C, each 0 to 1;
 * a corner the nearest feature does not touch has weight zero.
 * @returns The squared distance from P.
 */
export function closestPointOnTriangle(
  px: number,
  py: number,
  pz: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
  weights: Float64Array,
): number {
  const abx: number = bx - ax;
  const aby: number = by - ay;
  const abz: number = bz - az;
  const acx: number = cx - ax;
  const acy: number = cy - ay;
  const acz: number = cz - az;
  const apx: number = px - ax;
  const apy: number = py - ay;
  const apz: number = pz - az;
  const d1: number = abx * apx + aby * apy + abz * apz;
  const d2: number = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) {
    weights[0] = 1;
    weights[1] = 0;
    weights[2] = 0;
    return apx * apx + apy * apy + apz * apz;
  }
  const bpx: number = px - bx;
  const bpy: number = py - by;
  const bpz: number = pz - bz;
  const d3: number = abx * bpx + aby * bpy + abz * bpz;
  const d4: number = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) {
    weights[0] = 0;
    weights[1] = 1;
    weights[2] = 0;
    return bpx * bpx + bpy * bpy + bpz * bpz;
  }
  const vc: number = d1 * d4 - d3 * d2;
  // Where A and B coincide AB has no length, and AC tells the nearest point.
  if (vc <= 0 && d1 >= 0 && d3 <= 0 && d1 > d3) {
    const along: number = d1 / (d1 - d3);
    weights[0] = 1 - along;
    weights[1] = along;
    weights[2] = 0;
    const dx: number = apx - along * abx;
    const dy: number = apy - along * aby;
    const dz: number = apz - along * abz;
    return dx * dx + dy * dy + dz * dz;
  }
  const cpx: number = px - cx;
  const cpy: number = py - cy;
  const cpz: number = pz - cz;
  const d5: number = abx * cpx + aby * cpy + abz * cpz;
  const d6: number = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) {
    weights[0] = 0;
    weights[1] = 0;
    weights[2] = 1;
    return cpx * cpx + cpy * cpy + cpz * cpz;
  }

  let v: number;
  let w: number;
  const vb: number = d5 * d2 - d1 * d6;
  const va: number = d3 * d6 - d5 * d4;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    v = 0;
    w = d2 / (d2 - d6);
    weights[0] = 1 - w;
  } else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    w = (d4 - d3) / (d4 - d3 + (d5 - d6));
    v = 1 - w;
    weights[0] = 0;
  } else {
    const total: number = va + vb + vc;
    if (total > 0) {
      v = vb / total;
      w = vc / total;
      weights[0] = va / total;
    } else {
      const bcx: number = cx - bx;
      const bcy: number = cy - by;
      const bcz: number = cz - bz;
      const ab: number = segmentShare(d1, abx * abx + aby * aby + abz * abz);
      const bc: number = segmentShare(
        bcx * bpx + bcy * bpy + bcz * bpz,
        bcx * bcx + bcy * bcy + bcz * bcz,
      );
      const ac: number = segmentShare(d2, acx * acx + acy * acy + acz * acz);
      const onAb: number = square(
        apx - ab * abx,
        apy - ab * aby,
        apz - ab * abz,
      );
      const onBc: number = square(
        bpx - bc * bcx,
        bpy - bc * bcy,
        bpz - bc * bcz,
      );
      const onAc: number = square(
        apx - ac * acx,
        apy - ac * acy,
        apz - ac * acz,
      );
      if (onAc < onAb && onAc < onBc) {
        weights[0] = 1 - ac;
        weights[1] = 0;
        weights[2] = ac;
        return onAc;
      }
      if (onBc < onAb) {
        weights[0] = 0;
        weights[1] = 1 - bc;
        weights[2] = bc;
        return onBc;
      }
      weights[0] = 1 - ab;
      weights[1] = ab;
      weights[2] = 0;
      return onAb;
    }
  }
  weights[1] = v;
  weights[2] = w;
  // Read from A's offset, so rounding follows the triangle's size and not its
  // distance from the origin.
  const x: number = apx - v * abx - w * acx;
  const y: number = apy - v * aby - w * acy;
  const z: number = apz - v * abz - w * acz;
  return x * x + y * y + z * z;
}

function square(x: number, y: number, z: number): number {
  return x * x + y * y + z * z;
}
