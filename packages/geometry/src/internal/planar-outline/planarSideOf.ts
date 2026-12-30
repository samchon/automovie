import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { orient2d } from "../binary64/orient2d";

// Keep the scalar coordinates in registers across box, boundary and ray tests.
export function planarSideOf(
  ax: number, ay: number, bx: number, by: number, cx: number, cy: number, rounding: number,
): -1 | 0 | 1 {
  if (ax === bx && (ay === by || cx === ax)) return 0;
  if (ay === by && cy === ay) return 0;
  if (rounding <= 0) {
    const side: number = orient2d(ax, ay, bx, by, cx, cy);
    return side < 0 ? -1 : side > 0 ? 1 : 0;
  }
  const dx: number = bx - ax;
  const dy: number = by - ay;
  const x: number = cx - ax;
  const y: number = cy - ay;
  const spans: number = Math.abs(dx) + Math.abs(dy) + Math.abs(x) + Math.abs(y);
  // Overflowing differences or products must not enter a subtraction.
  if (spans < Infinity) {
    const left: number = dx * y;
    const right: number = dy * x;
    const band: number = (2 * rounding) * spans;
    const size: number = Math.abs(left) + Math.abs(right) + band;
    if (size < Infinity) {
      const cross: number = left - right;
      // At most six roundings per term including the band comparison.
      // Cover their higher orders and the absolute errors of tiny products.
      const error: number = 16 * (Number.EPSILON * size + Number.MIN_VALUE);
      if (Math.abs(cross) > band + error) return cross > 0 ? 1 : -1;
      if (Math.abs(cross) < band - error) return 0;
    }
  }
  const grid: bigint[] = finiteBinary64Grid([ax, ay, bx, by, cx, cy, rounding]);
  const u: bigint = grid[2]! - grid[0]!;
  const v: bigint = grid[3]! - grid[1]!;
  const p: bigint = grid[4]! - grid[0]!;
  const q: bigint = grid[5]! - grid[1]!;
  const det: bigint = u * q - v * p;
  const length: bigint = (u < 0n ? -u : u) + (v < 0n ? -v : v) +
    (p < 0n ? -p : p) + (q < 0n ? -q : q);
  const tolerance: bigint = 2n * grid[6]! * length;
  return det > tolerance ? 1 : det < -tolerance ? -1 : 0;
}
