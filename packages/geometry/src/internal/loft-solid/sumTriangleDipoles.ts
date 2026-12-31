import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { writeLoftTriangleCoeffs } from "./writeLoftTriangleCoeffs";

/**
 * Seven numbers per hierarchy node: the area vector of its triangles, their
 * centre of area and the radius that encloses them.
 *
 * Barill, Dickson, Schmidt, Levin and Jacobson 2018, "Fast Winding Numbers for
 * Soups and Clouds", first-order expansion.
 *
 * @param coefficients When requested, store the projection terms from the same two edges.
 */
export function sumTriangleDipoles(
  positions: Float64Array,
  triangles: Int32Array,
  nodes: Int32Array,
  outAreas?: Float64Array,
  coefficients?: Float64Array,
): Float64Array {
  const count: number = nodes.length / 2;
  const out: Float64Array = new Float64Array(7 * count);
  const areas: Float64Array =
    outAreas !== undefined && outAreas.length >= count
      ? outAreas
      : new Float64Array(count);
  // Children follow their parent, so the reverse order meets them first.
  for (let node = count - 1; node >= 0; --node) {
    const first: number = nodes[2 * node]!;
    const second: number = nodes[2 * node + 1]!;
    const o: number = 7 * node;
    if (second > 0) {
      let totalArea: number = 0;
      for (let side = 0; side < 2; ++side) {
        const child: number = nodes[2 * node + side]!;
        const childArea: number = areas[child]!;
        totalArea += childArea;
        for (let a = 0; a < 3; ++a) {
          out[o + a]! += out[7 * child + a]!;
          out[o + 3 + a]! += childArea * out[7 * child + 3 + a]!;
        }
      }
      areas[node] = totalArea;
    } else {
      let totalArea: number = 0;
      for (let k = first; k < first - second; ++k) {
        const a: number = 3 * triangles[3 * k]!;
        const b: number = 3 * triangles[3 * k + 1]!;
        const c: number = 3 * triangles[3 * k + 2]!;
        const ax: number = positions[a]!;
        const ay: number = positions[a + 1]!;
        const az: number = positions[a + 2]!;
        const bx: number = positions[b]!;
        const by: number = positions[b + 1]!;
        const bz: number = positions[b + 2]!;
        const cx: number = positions[c]!;
        const cy: number = positions[c + 1]!;
        const cz: number = positions[c + 2]!;
        const ux: number = bx - ax;
        const uy: number = by - ay;
        const uz: number = bz - az;
        const vx: number = cx - ax;
        const vy: number = cy - ay;
        const vz: number = cz - az;
        if (coefficients)
          writeLoftTriangleCoeffs(coefficients, k, ax, ay, az, ux, uy, uz, vx, vy, vz);
        const x: number = (uy * vz - uz * vy) / 2;
        const y: number = (uz * vx - ux * vz) / 2;
        const z: number = (ux * vy - uy * vx) / 2;
        const area: number = hypotBinary64(x, y, z);
        totalArea += area;
        out[o]! += x;
        out[o + 1]! += y;
        out[o + 2]! += z;
        out[o + 3]! += area * (ax + bx + cx) / 3;
        out[o + 4]! += area * (ay + by + cy) / 3;
        out[o + 5]! += area * (az + bz + cz) / 3;
      }
      areas[node] = totalArea;
    }
    const denom: number = areas[node]! || 1;
    for (let a = 0; a < 3; ++a) out[o + 3 + a]! /= denom;
    const squared = (at: Float64Array, from: number): number => {
      const x: number = at[from]! - out[o + 3]!;
      const y: number = at[from + 1]! - out[o + 4]!;
      const z: number = at[from + 2]! - out[o + 5]!;
      return x * x + y * y + z * z;
    };
    if (second > 0)
      out[o + 6] = Math.max(
        Math.sqrt(squared(out, 7 * first + 3)) + out[7 * first + 6]!,
        Math.sqrt(squared(out, 7 * second + 3)) + out[7 * second + 6]!,
      );
    else {
      // The same increasing square root applies to all corners of a leaf.
      let farthest: number = 0;
      for (let k = 3 * first; k < 3 * (first - second); ++k)
        farthest = Math.max(farthest, squared(positions, 3 * triangles[k]!));
      out[o + 6] = Math.sqrt(farthest);
    }
  }
  return out;
}
