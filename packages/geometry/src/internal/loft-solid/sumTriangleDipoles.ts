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
    const cx0: number = out[o + 3]! / denom;
    const cy0: number = out[o + 4]! / denom;
    const cz0: number = out[o + 5]! / denom;
    out[o + 3] = cx0;
    out[o + 4] = cy0;
    out[o + 5] = cz0;
    if (second > 0) {
      const f3: number = 7 * first + 3;
      const fx: number = out[f3]! - cx0;
      const fy: number = out[f3 + 1]! - cy0;
      const fz: number = out[f3 + 2]! - cz0;
      const s3: number = 7 * second + 3;
      const sx: number = out[s3]! - cx0;
      const sy: number = out[s3 + 1]! - cy0;
      const sz: number = out[s3 + 2]! - cz0;
      out[o + 6] = Math.max(
        Math.sqrt(fx * fx + fy * fy + fz * fz) + out[f3 + 3]!,
        Math.sqrt(sx * sx + sy * sy + sz * sz) + out[s3 + 3]!,
      );
    } else {
      // The same increasing square root applies to all corners of a leaf.
      let farthest: number = 0;
      const end: number = 3 * (first - second);
      for (let k = 3 * first; k < end; ++k) {
        const p: number = 3 * triangles[k]!;
        const dx: number = positions[p]! - cx0;
        const dy: number = positions[p + 1]! - cy0;
        const dz: number = positions[p + 2]! - cz0;
        const sq: number = dx * dx + dy * dy + dz * dz;
        if (sq > farthest) farthest = sq;
      }
      out[o + 6] = Math.sqrt(farthest);
    }
  }
  return out;
}
