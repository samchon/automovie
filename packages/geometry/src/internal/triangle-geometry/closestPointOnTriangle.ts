import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { segmentShare } from "../segment-geometry/segmentShare";
import { writeSurfaceWeights } from "../surface-tree/writeSurfaceWeights";
import { projectTriangleGrid } from "./projectTriangleGrid";

/**
 * Sums of offset components whose fourth powers stay in range.
 *
 * Every product of two offsets is at most the square of the sum `s`, so the
 * terms of the weights add up to at most `6 s⁴`, below `2^1003`. The last bit of
 * `s⁴` is above `2^-853`.
 */
const LEAST: number = powerOfTwo(-200);
const MOST: number = powerOfTwo(250);
/** Sums beyond which one step of `2^±400` is not enough. */
const TINY: number = powerOfTwo(-600);
const HUGE: number = powerOfTwo(640);
/**
 * Share of the square of the size by which another point may seem nearer.
 *
 * The rounding of that reading is below `2^-46` of the same square, so the
 * promised `2^-40` covers both.
 */
const SLACK: number = powerOfTwo(-41);

/**
 * The point of triangle ABC nearest P (Ericson 2005, section 5.1.5,
 * `ClosestPtPointTriangle`). A triangle of no area is read as its nearest edge.
 *
 * The square of the distance to the named point differs from the least one by at
 * most `2^-40 s²`, where `s` adds the sizes of all components of AB, AC and AP. A
 * thin triangle seen from far can have an area below the rounding of its terms.
 * Where the terms do not reach the bound, whole numbers decide. No other triangle
 * allocates.
 *
 * Lengths whose fourth powers leave the range are first scaled by a power of two,
 * so the weights hold even where the squared distance is `Infinity` or 0.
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
  const size: number = Math.abs(abx) + Math.abs(aby) + Math.abs(abz) +
    (Math.abs(acx) + Math.abs(acy) + Math.abs(acz)) +
    (Math.abs(apx) + Math.abs(apy) + Math.abs(apz));
  // The offsets themselves can overflow, so the corners are scaled down.
  if (size > MOST)
    return measureScaled(
      powerOfTwo(size > HUGE ? -800 : -400),
      px, py, pz, ax, ay, az, bx, by, bz, cx, cy, cz, weights,
    );
  // Corners can be too great to scale up with their offsets.
  if (size < LEAST && size > 0)
    return measureScaled(
      powerOfTwo(size < TINY ? 800 : 400),
      apx, apy, apz, 0, 0, 0, abx, aby, abz, acx, acy, acz, weights,
    );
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
    return settle(weights, size, apx, apy, apz, abx, aby, abz, acx, acy, acz);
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
    // A term that rounds below zero would name a point outside, so the edges are tried instead.
    if (va >= 0 && vb >= 0 && vc >= 0 && total > 0) {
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
        v = 0;
        w = ac;
        weights[0] = 1 - ac;
      } else if (onBc < onAb) {
        v = 1 - bc;
        w = bc;
        weights[0] = 0;
      } else {
        v = ab;
        w = 0;
        weights[0] = 1 - ab;
      }
    }
  }
  weights[1] = v;
  weights[2] = w;
  return settle(weights, size, apx, apy, apz, abx, aby, abz, acx, acy, acz);
}

/**
 * Square the way from the named point Q to P, after replacing weights that miss the bound.
 *
 * For every point W of the triangle, `|P - W|² >= |P - Q|² - 2 (P - Q)·(W - Q)`, and
 * the product is greatest at a corner. So twice that product bounds what Q loses,
 * whatever the shape. The corner regions need no such check, because their own sign
 * tests hold the products at both other corners below their rounding.
 *
 * Offsets are read from A, so rounding follows the triangle's size and not its
 * distance from the origin.
 *
 * @reference [Jaggi](https://proceedings.mlr.press/v28/jaggi13.pdf) section 2: linearization gap over a convex hull
 */
function settle(
  weights: Float64Array, size: number,
  px: number, py: number, pz: number,
  ux: number, uy: number, uz: number,
  vx: number, vy: number, vz: number,
): number {
  const v: number = weights[1]!;
  const w: number = weights[2]!;
  const x: number = px - v * ux - w * vx;
  const y: number = py - v * uy - w * vy;
  const z: number = pz - v * uz - w * vz;
  const b: number = x * ux + y * uy + z * uz;
  const c: number = x * vx + y * vy + z * vz;
  if (2 * (Math.max(0, b, c) - v * b - w * c) > SLACK * size * size) {
    writeSurfaceWeights(
      projectTriangleGrid(finiteBinary64Grid([px, py, pz, ux, uy, uz, vx, vy, vz, 1])),
      weights,
    );
    const s: number = weights[1]!;
    const t: number = weights[2]!;
    return square(px - s * ux - t * vx, py - s * uy - t * vy, pz - s * uz - t * vz);
  }
  return x * x + y * y + z * z;
}

/**
 * Read the triangle after scaling every length by a power of two.
 *
 * An infinite coordinate counts as the greatest finite one, its limit.
 */
function measureScaled(
  scale: number,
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
  const at = (value: number): number =>
    Math.max(-Number.MAX_VALUE, Math.min(Number.MAX_VALUE, value)) * scale;
  return closestPointOnTriangle(
    at(px), at(py), at(pz),
    at(ax), at(ay), at(az),
    at(bx), at(by), at(bz),
    at(cx), at(cy), at(cz),
    weights,
  ) / scale / scale;
}

function square(x: number, y: number, z: number): number {
  return x * x + y * y + z * z;
}
