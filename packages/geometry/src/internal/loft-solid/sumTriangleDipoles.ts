import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/**
 * Seven numbers per hierarchy node: the area vector of its triangles, their
 * centre of area and the radius that encloses them.
 *
 * Barill, Dickson, Schmidt, Levin and Jacobson 2018, "Fast Winding Numbers for
 * Soups and Clouds", first-order expansion.
 */
export function sumTriangleDipoles(
  positions: Float64Array,
  triangles: Int32Array,
  nodes: Int32Array,
  outAreas?: Float64Array,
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
        const ux: number = positions[b]! - positions[a]!;
        const uy: number = positions[b + 1]! - positions[a + 1]!;
        const uz: number = positions[b + 2]! - positions[a + 2]!;
        const vx: number = positions[c]! - positions[a]!;
        const vy: number = positions[c + 1]! - positions[a + 1]!;
        const vz: number = positions[c + 2]! - positions[a + 2]!;
        const x: number = (uy * vz - uz * vy) / 2;
        const y: number = (uz * vx - ux * vz) / 2;
        const z: number = (ux * vy - uy * vx) / 2;
        const area: number = hypotBinary64(x, y, z);
        totalArea += area;
        out[o]! += x;
        out[o + 1]! += y;
        out[o + 2]! += z;
        for (let i = 0; i < 3; ++i)
          out[o +
            3 +
            i]! +=
            area * (positions[a +
            i]! +
            positions[b +
            i]! +
            positions[c +
            i]!) / 3;
      }
      areas[node] = totalArea;
    }
    const denom: number = areas[node]! || 1;
    for (let a = 0; a < 3; ++a) out[o + 3 + a]! /= denom;
    const away = (at: Float64Array, from: number): number => {
      const x: number = at[from]! - out[o + 3]!;
      const y: number = at[from + 1]! - out[o + 4]!;
      const z: number = at[from + 2]! - out[o + 5]!;
      return Math.sqrt(x * x + y * y + z * z);
    };
    if (second > 0)
      out[o + 6] = Math.max(
        away(out, 7 * first + 3) + out[7 * first + 6]!, away(out, 7 * second + 3) + out[7 * second + 6]!,
      );
    else
      for (let k = 3 * first; k < 3 * (first - second); ++k)
        out[o + 6] = Math.max(out[o + 6]!, away(positions, 3 * triangles[k]!));
  }
  return out;
}
