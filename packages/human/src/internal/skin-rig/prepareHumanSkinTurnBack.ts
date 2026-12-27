import { AutoMovieGeometrySkinning } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

/**
 * Prepare the way back of a shift through the skin's turn, for shapes that are
 * read in a pose and stored before it.
 *
 * @param mesh The bound skin.
 * @returns For a pose and the vertices that may be asked, the reader that carries a
 *   vertex's posed shift to the rest skin by the inverse of the skinning's linear
 *   part.
 */
export function prepareHumanSkinTurnBack(
  mesh: IAutoMovieMesh,
  restBones: readonly IAutoMovieResolvedBone[],
): (
  bones: readonly IAutoMovieResolvedBone[],
  vertices: readonly number[],
) => (v: number, shift: readonly number[], out: number[]) => void {
  const read: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinJacobians> =
    AutoMovieGeometrySkinning.prepareSkinJacobians(mesh, restBones);
  return (bones, vertices) => {
    const rows: Map<number, number> = new Map();
    // Most poses are only looked at, so the turns wait for the first shift.
    let turns: Float64Array | undefined;
    // Cramer's rule on the turn's columns.
    return (v: number, shift: readonly number[], out: number[]): void => {
      if (!turns) {
        for (let row: number = 0; row < vertices.length; ++row)
          rows.set(vertices[row]!, row);
        turns = read(bones, vertices, new Float64Array(9 * vertices.length));
      }
      const o: number = 9 * rows.get(v)!;
      const a: number = turns[o]!;
      const b: number = turns[o + 1]!;
      const c: number = turns[o + 2]!;
      const d: number = turns[o + 3]!;
      const e: number = turns[o + 4]!;
      const f: number = turns[o + 5]!;
      const g: number = turns[o + 6]!;
      const h: number = turns[o + 7]!;
      const i: number = turns[o + 8]!;
      const x: number = e * i - f * h;
      const y: number = f * g - d * i;
      const z: number = d * h - e * g;
      const size: number = a * x + b * y + c * z;
      const p: number = shift[0]!;
      const q: number = shift[1]!;
      const r: number = shift[2]!;
      out[0] = (x * p + (c * h - b * i) * q + (b * f - c * e) * r) / size;
      out[1] = (y * p + (a * i - c * g) * q + (c * d - a * f) * r) / size;
      out[2] = (z * p + (b * g - a * h) * q + (a * e - b * d) * r) / size;
    };
  };
}
