import type { IAutoMovieSkinSurface } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";

/**
 * Prepare the largest distance of a solved surface from the line between two
 * others, in metres, or in shares of what each vertex may miss.
 *
 * @param reach Vertices whose position the correctives can change, increasing.
 * @param vertexCount The mesh's vertices.
 * @param limits Metres that each vertex may miss, one per vertex and all above zero.
 *   With them the measure is the largest quotient of a distance and its limit.
 * @returns The measure. `share` runs from 0 at `from` to 1 at `to`.
 */
export function prepareSkinKeyMiss(
  reach: Int32Array,
  vertexCount: number,
  limits?: Float64Array,
): (
  from: ISurface,
  to: ISurface,
  share: number,
  solved: ISurface,
) => number {
  /** Sums of each vertex's distance from the line, zeros between calls. */
  const off: Float64Array = new Float64Array(3 * vertexCount);
  return (from, to, share, solved): number => {
    const p: number = (1 - share) * from.unit;
    const q: number = share * to.unit;
    const r: number = solved.unit;
    const a: ArrayLike<number> = from.corrected;
    const b: ArrayLike<number> = to.corrected;
    const c: ArrayLike<number> = solved.corrected;
    const corrected = a.length !== 0 || b.length !== 0 || c.length !== 0;
    if (corrected)
      for (let i: number = 0; i < reach.length; ++i) {
        const at: number = 3 * reach[i]!;
        const e: number = 3 * i;
        off[at] = p * (a[e] ?? 0) + q * (b[e] ?? 0) - r * (c[e] ?? 0);
        off[at + 1] = p * (a[e + 1] ?? 0) + q * (b[e + 1] ?? 0) - r * (c[e + 1] ?? 0);
        off[at + 2] = p * (a[e + 2] ?? 0) + q * (b[e + 2] ?? 0) - r * (c[e + 2] ?? 0);
      }
    const pressed = [
      [from, 1 - share],
      [to, share],
      [solved, -1],
    ] as const;
    for (const [{ vertices, shifts }, weight] of pressed)
      for (let i: number = 0; i < vertices.length; ++i)
        for (let k: number = 0; k < 3; ++k) {
          const at: number = 3 * vertices[i]! + k;
          off[at] = off[at]! + weight * shifts[3 * i + k]!;
        }
    let square = 0;
    let extreme = 0;
    if (corrected) measure(reach);
    for (const [{ vertices }] of pressed) measure(vertices);
    return Math.max(Math.sqrt(square), extreme);

    function measure(vertices: Int32Array): void {
      for (let i = 0; i < vertices.length; ++i) {
        const vertex = vertices[i]!;
        const at = 3 * vertex;
        const x = off[at]!, y = off[at + 1]!, z = off[at + 2]!;
        // All contributions have been added. Later visits to this vertex see zero.
        if (x === 0 && y === 0 && z === 0) continue;
        off[at + 2] = 0;
        off[at + 1] = 0;
        off[at] = 0;
        const limit = limits ? limits[vertex]! : 1;
        const distance = x * x + y * y + z * z;
        const divisor = limit * limit;
        const one = distance / divisor;
        // Keep one square root for the usual range. A squared operand or quotient
        // outside the normal range loses information even for a finite ratio.
        if (distance >= MINIMUM_NORMAL_BINARY64 && distance < Infinity && divisor >= MINIMUM_NORMAL_BINARY64 &&
            divisor < Infinity && one >= MINIMUM_NORMAL_BINARY64 && one < Infinity) {
          if (one > square) square = one;
        } else {
          const scaled = limit > 1
            ? hypotBinary64(x / limit, y / limit, z / limit)
            : hypotBinary64(x, y, z) / limit;
          if (scaled > extreme) extreme = scaled;
        }
      }
    }
  };
}

/** The displacements of a surface, stored or just solved. */
type ISurface = Pick<IAutoMovieSkinSurface, "unit" | "vertices" | "shifts"> & {
  readonly corrected: ArrayLike<number>;
};
