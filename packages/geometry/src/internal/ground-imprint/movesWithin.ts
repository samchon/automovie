import type { AutoMovieGeometryGroundImprint } from "../../space/AutoMovieGeometryGroundImprint";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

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
  // Squaring large spacing or displacements can overflow to Infinity; fall back to scale-safe hypot.
  const canSquare: boolean = limitSq < Infinity;
  let moved: boolean = false;
  for (let i: number = 0; i < p.length; i += 3) {
    const x: number = p[i]! - q[i]!;
    const y: number = p[i + 1]! - q[i + 1]!;
    const z: number = p[i + 2]! - q[i + 2]!;
    if (x === 0 && y === 0 && z === 0) continue;
    moved = true;
    if (Math.abs(x) > distance || Math.abs(y) > distance || Math.abs(z) > distance)
      return "far";
    if (canSquare) {
      const d2: number = x * x + y * y + z * z;
      if (d2 > limitSq) return "far";
    } else if (hypotBinary64(x, y, z) > distance) {
      return "far";
    }
  }
  return moved ? "within" : "same";
}
