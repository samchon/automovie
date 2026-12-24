import { AutoMovieGeometrySkinning } from "@automovie/geometry";
import type {
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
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
  helpers: readonly IAutoMovieHelperBone[] | undefined,
): (
  bones: readonly IAutoMovieResolvedBone[],
  poses: readonly IAutoMovieHelperPose[] | undefined,
  vertices: readonly number[],
) => (v: number, shift: readonly number[], out: number[]) => void {
  const read: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinJacobians> =
    AutoMovieGeometrySkinning.prepareSkinJacobians(mesh, restBones, helpers);
  return (bones, poses, vertices) => {
    const rows: Map<number, number> = new Map(
      vertices.map((v: number, row: number): [number, number] => [v, row]),
    );
    // Most poses are only looked at, so the turns wait for the first shift.
    let turns: Float64Array | undefined;
    // Cramer's rule on the turn's columns.
    return (v: number, shift: readonly number[], out: number[]): void => {
      turns ??=
        read(bones, vertices, new Float64Array(9 * vertices.length), poses);
      const o: number = 9 * rows.get(v)!;
      const [a, b, c, d, e, f, g, h, i]: number[] = Array.from(
        turns.subarray(o, o + 9),
      );
      const x: number = e! * i! - f! * h!;
      const y: number = f! * g! - d! * i!;
      const z: number = d! * h! - e! * g!;
      const size: number = a! * x + b! * y + c! * z;
      const [p, q, r]: readonly number[] = shift;
      out[0] =
        (x * p! +
        (c! * h! -
        b! * i!) * q! +
        (b! * f! -
        c! * e!) * r!) / size;
      out[1] =
        (y * p! +
        (a! * i! -
        c! * g!) * q! +
        (c! * d! -
        a! * f!) * r!) / size;
      out[2] =
        (z * p! +
        (b! * g! -
        a! * h!) * q! +
        (a! * e! -
        b! * d!) * r!) / size;
    };
  };
}
