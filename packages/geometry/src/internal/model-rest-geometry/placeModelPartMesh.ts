import type { IAutoMovieMesh } from "@automovie/interface";

import * as AutoMovieGeometryMeshTopologyOperations from "../../operations/AutoMovieGeometryMeshTopologyOperations";

const triangleIndicesOf = AutoMovieGeometryMeshTopologyOperations.triangleIndicesOf;

/**
 * Carry one part's realized mesh into its model's frame.
 *
 * The matrix is the part's entry from `modelPartMatrices`: its own
 * transform, then its resolved bone's rest placement. A null matrix keeps the
 * mesh itself, so a part authored in the model frame keeps its coordinates bit
 * for bit. Only positions move; every other buffer is shared with the input,
 * which is only read. Model crossings, model contacts and the form expectation
 * check place their parts through this one function.
 * Parameter mesh: The part's realized mesh, in part-local metres.
 * Parameter matrix: The part's column-major placement, or null.
 * Parameter label: Name the index refusal gives the part.
 * Returns: The mesh with positions in model metres.
 * The `triangleIndicesOf` refusal for a malformed index buffer.
 */
export function placeModelPartMesh(
  mesh: IAutoMovieMesh,
  matrix: readonly number[] | null,
  label: string,
): IAutoMovieMesh {
  triangleIndicesOf(mesh, label);
  if (matrix === null) return mesh;
  const src: ArrayLike<number> = mesh.positions;
  const n: number = src.length;
  const positions: number[] = new Array<number>(n);
  const m0: number = matrix[0]!;
  const m1: number = matrix[1]!;
  const m2: number = matrix[2]!;
  const m4: number = matrix[4]!;
  const m5: number = matrix[5]!;
  const m6: number = matrix[6]!;
  const m8: number = matrix[8]!;
  const m9: number = matrix[9]!;
  const m10: number = matrix[10]!;
  const m12: number = matrix[12]!;
  const m13: number = matrix[13]!;
  const m14: number = matrix[14]!;
  for (let at: number = 0; at < n; at += 3) {
    const px: number = src[at]!;
    const py: number = src[at + 1]!;
    const pz: number = src[at + 2]!;
    positions[at] = m0 * px + m4 * py + m8 * pz + m12;
    positions[at + 1] = m1 * px + m5 * py + m9 * pz + m13;
    positions[at + 2] = m2 * px + m6 * py + m10 * pz + m14;
  }
  return { ...mesh, positions };
}
