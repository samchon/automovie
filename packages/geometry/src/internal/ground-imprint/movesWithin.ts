import type { AutoMovieGeometryGroundImprint } from "../../space/AutoMovieGeometryGroundImprint";
import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";

/**
 * Classify how far any vertex of a body moved between two poses:
 * `"same"` when all vertices are identical, `"within"` when all stay within `distance`,
 * or `"far"` when at least one exceeds `distance`.
 */
export function movesWithin(
  a: AutoMovieGeometryGroundImprint.ISurface,
  b: AutoMovieGeometryGroundImprint.ISurface,
  distance: number,
): "same" | "within" | "far" {
  const p: ArrayLike<number> = a.positions;
  const q: ArrayLike<number> = b.positions;
  const limitSq: number = distance * distance;
  let moved: boolean = false;
  for (let i: number = 0; i < p.length; i += 3) {
    const px: number = p[i]!, py: number = p[i + 1]!, pz: number = p[i + 2]!;
    const qx: number = q[i]!, qy: number = q[i + 1]!, qz: number = q[i + 2]!;
    const x: number = px - qx;
    const y: number = py - qy;
    const z: number = pz - qz;
    if (x === 0 && y === 0 && z === 0) continue;
    moved = true;
    if (Math.abs(x) > distance || Math.abs(y) > distance || Math.abs(z) > distance)
      return "far";
    const d2: number = x * x + y * y + z * z;
    const scale: number = Math.max(d2, limitSq);
    // Two differences per square and the three-term sum leave fewer than
    // eight rounding units on either side. Include subnormal residuals.
    if (scale < Infinity &&
        Math.abs(d2 - limitSq) > 16 * (Number.EPSILON * scale + Number.MIN_VALUE)) {
      if (d2 > limitSq) return "far";
      continue;
    }
    const grid: bigint[] = finiteBinary64Grid([px, py, pz, qx, qy, qz, distance]);
    const dx: bigint = grid[0]! - grid[3]!;
    const dy: bigint = grid[1]! - grid[4]!;
    const dz: bigint = grid[2]! - grid[5]!;
    if (dx * dx + dy * dy + dz * dz > grid[6]! * grid[6]!) return "far";
  }
  return moved ? "within" : "same";
}
