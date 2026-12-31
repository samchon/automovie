import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySkinOffsetOperations,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

/**
 * Prepare the way back of a shift through the skin's turn, for shapes that are
 * read in a pose and stored before it.
 *
 * @param mesh The bound skin.
 * @param onMiss Receives the vertex and fraction of a position or normal
 *   change left unresolved by a compressed blend.
 * @returns For a pose and the vertices that may be asked, the reader that carries a
 *   vertex's posed shift to the rest skin by the limited inverse of the skinning's linear
 *   part.
 */
export function prepareHumanSkinTurnBack(
  mesh: IAutoMovieMesh,
  restBones: readonly IAutoMovieResolvedBone[],
  onMiss?: (vertex: number, share: number) => void,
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
    let offset: Float64Array | undefined;
    return (v: number, shift: readonly number[], out: number[]): void => {
      if (!turns) {
        for (let row: number = 0; row < vertices.length; ++row)
          rows.set(vertices[row]!, row);
        turns = read(bones, vertices, new Float64Array(9 * vertices.length));
      }
      const row = rows.get(v);
      if (row === undefined) throw new RangeError(`No prepared skin turn for vertex ${v}.`);
      const x = shift[0]!, y = shift[1]!, z = shift[2]!;
      // Geometry adds to the rest displacement. Each read here replaces it.
      offset ??= new Float64Array(3);
      offset.fill(0);
      const short = AutoMovieGeometrySkinOffsetOperations.restoreSkinOffset(
        turns, 9 * row, x, y, z, offset, 0,
      );
      out[0] = offset[0]!;
      out[1] = offset[1]!;
      out[2] = offset[2]!;
      if (short > 0) onMiss?.(v, short / AutoMovieGeometryMath.hypot(x, y, z));
    };
  };
}
