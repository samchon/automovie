import type {
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { ISkinNormalChange } from "./ISkinNormalChange";
import type { prepareJointTransforms } from "./prepareJointTransforms";
import { prepareSkinEvaluation } from "./prepareSkinEvaluation";
import { prepareSkinNormalChange } from "./prepareSkinNormalChange";
import { resolveSmoothVertices } from "./resolveSmoothVertices";

/**
 * Prepare what the displacements of a pose add to the normals of a skin.
 *
 * A bend takes large corrective displacements, and the rest shape folds over
 * itself under them, so its normals say nothing about the posed surface. The
 * normals are taken where the skin is drawn, once with the displacements and once
 * without (`prepareSkinNormalChange`). The copies of a point that a texture seam
 * split share the faces of all of them (`resolveSmoothVertices`). The difference
 * of the two unit normals is what the displacements add. It is zero where nothing
 * round a vertex is displaced, so it ends without a step.
 *
 * @param mesh A skinned mesh in its rest shape. Its normals tell a texture seam
 *   from a hard edge.
 * @param vertices The vertices to read. Faces round them are read whole.
 * @param rest The links at rest.
 * @returns The evaluator. It writes the additions at the listed vertices' source
 *   places in `out`. `offsets` are the pose's displacements
 *   (`prepareSkinOffsets`). No addition is longer than `longest`. It returns the greatest length
 *   by which a unit normal stays short of its change, as `restoreSkinOffset` limits the way back.
 */
export function prepareSkinNormals(
  mesh: IAutoMovieMesh,
  vertices: Int32Array,
  rest: readonly IAutoMovieResolvedBone[],
  smooth: Int32Array = vertices.length ? resolveSmoothVertices(mesh) : new Int32Array(0),
): (
  posed: readonly IAutoMovieResolvedBone[],
  offsets: Float64Array,
  out: Float64Array,
  longest?: number,
  transforms?: ReturnType<typeof prepareJointTransforms>,
) => number {
  if (!vertices.length) return () => 0;
  const size: number = mesh.positions.length;
  const { rim, write }: ISkinNormalChange = prepareSkinNormalChange(mesh, vertices, smooth);
  const evaluate: ReturnType<typeof prepareSkinEvaluation> = prepareSkinEvaluation(
    mesh,
    rest,
  );
  const points: Float64Array = new Float64Array(size);
  const base: Float64Array = new Float64Array(size);
  const blends: Float64Array = new Float64Array(9 * vertices.length);

  return (posed, offsets, out, longest, transforms): number => {
    const read = evaluate(posed, undefined, offsets, transforms);
    read(vertices, blends, points, undefined, undefined, undefined, base);
    if (rim.length) read(rim, undefined, points, undefined, undefined, undefined, base);
    return write(base, points, blends, out, longest);
  };
}
