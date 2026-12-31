import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { orient3dFilterScalars } from "../binary64/orient3dFilterScalars";

/**
 * Sign of the face normal along the inside-to-outside tetrahedron edge.
 *
 * A face can land on an endpoint or move slightly past it under welding.
 * Opposite certified sides settle the sign. Otherwise take the difference
 * of the exact determinants before rounding, including at extreme scales.
 */
export function orientMetaballFace(
  positions: readonly number[],
  a: number,
  b: number,
  c: number,
  from: AutoMovieVector3Tuple,
  to: AutoMovieVector3Tuple,
): number {
  const ax: number = positions[a]!, ay: number = positions[a + 1]!, az: number = positions[a + 2]!;
  const bx: number = positions[b]!, by: number = positions[b + 1]!, bz: number = positions[b + 2]!;
  const cx: number = positions[c]!, cy: number = positions[c + 1]!, cz: number = positions[c + 2]!;
  const start: number = orient3dFilterScalars(
    ax, ay, az, bx, by, bz, cx, cy, cz, from[0], from[1], from[2],
  );
  if (start !== 0) {
    const end: number = orient3dFilterScalars(
      ax, ay, az, bx, by, bz, cx, cy, cz, to[0], to[1], to[2],
    );
    if (end !== 0 && (start > 0) !== (end > 0)) return start;
  }
  const grid: bigint[] = finiteBinary64Grid([
    ax, ay, az, bx, by, bz, cx, cy, cz, ...from, ...to,
  ]);
  for (let i: number = 0; i < 3; ++i) {
    grid[i + 3] = grid[i + 3]! - grid[i]!;
    grid[i + 6] = grid[i + 6]! - grid[i]!;
    grid[i + 12] = grid[i + 12]! - grid[i + 9]!;
  }
  let dot: bigint = 0n;
  for (let axis: number = 0; axis < 3; ++axis) {
    const i: number = (axis + 1) % 3;
    const j: number = (axis + 2) % 3;
    dot += (grid[3 + i]! * grid[6 + j]! - grid[3 + j]! * grid[6 + i]!) * grid[12 + axis]!;
  }
  return dot < 0n ? -1 : dot > 0n ? 1 : 0;
}
