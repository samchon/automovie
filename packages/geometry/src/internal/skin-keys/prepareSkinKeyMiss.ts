import type { IAutoMovieSkinSurface } from "@automovie/interface";

/** The displacements of a surface, stored or just solved. */
type ISurface = Pick<IAutoMovieSkinSurface, "unit" | "vertices" | "shifts"> & {
  readonly corrected: ArrayLike<number>;
};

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
    if (a.length !== 0)
      for (let i: number = 0; i < reach.length; ++i) {
        const at: number = 3 * reach[i]!;
        const e: number = 3 * i;
        off[at] = p * a[e]! + q * b[e]! - r * c[e]!;
        off[at + 1] = p * a[e + 1]! + q * b[e + 1]! - r * c[e + 1]!;
        off[at + 2] = p * a[e + 2]! + q * b[e + 2]! - r * c[e + 2]!;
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
    let square: number = 0;
    if (a.length !== 0) square = farthest(reach, square);
    for (const [{ vertices }] of pressed) square = farthest(vertices, square);
    for (const [{ vertices }] of pressed)
      for (let i: number = 0; i < vertices.length; ++i)
        off.fill(0, 3 * vertices[i]!, 3 * vertices[i]! + 3);
    return Math.sqrt(square);
  };

  function farthest(vertices: Int32Array, square: number): number {
    for (let i: number = 0; i < vertices.length; ++i) {
      const vertex: number = vertices[i]!;
      const at: number = 3 * vertex;
      const x: number = off[at]!;
      const y: number = off[at + 1]!;
      const z: number = off[at + 2]!;
      let one: number = x * x + y * y + z * z;
      if (limits) one /= limits[vertex]! * limits[vertex]!;
      if (one > square) square = one;
    }
    return square;
  }
}
