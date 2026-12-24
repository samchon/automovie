import type {
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { prepareSkinEvaluation } from "./prepareSkinEvaluation";
import { resolveSmoothVertices } from "./resolveSmoothVertices";
import { restoreSkinOffset } from "./restoreSkinOffset";

/**
 * Prepare the rest normals that a skin's own blend turns into the normals of
 * its posed surface.
 *
 * A bend takes large corrective displacements, and the rest shape folds over
 * itself under them, so its normals say nothing about the posed surface. The
 * normals are taken where the skin is drawn: each posed face adds its cross
 * product to its three corners. The copies of a point that a texture seam split
 * share the faces of all of them (`resolveSmoothVertices`). The inverse of the vertex's blend then carries
 * the sum back, because a shader turns a rest normal by the blend itself. Dual
 * quaternions turn a normal by their rotation alone.
 *
 * @param mesh A skinned mesh in its rest shape. Its normals tell a texture seam
 *   from a hard edge.
 * @param vertices The vertices to shade. Faces round them are read whole.
 * @param rest The skeleton's rest bones.
 * @param helpers The skeleton's helpers.
 * @returns The evaluator. It writes unit normals at the listed vertices' source
 *   places in `out`, and leaves a vertex without a face of any area alone.
 *   `offsets` are the pose's displacements (`prepareSkinOffsets`).
 * @reference mrdoob three.js r187 (MIT), `src/core/BufferGeometry.js`,
 *   `computeVertexNormals`: the sum of the faces' cross products.
 */
export function prepareSkinNormals(
  mesh: IAutoMovieMesh,
  vertices: Int32Array,
  rest: readonly IAutoMovieResolvedBone[],
  helpers?: readonly IAutoMovieHelperBone[],
): (
  posed: readonly IAutoMovieResolvedBone[],
  offsets: Float64Array,
  out: Float64Array,
  helperPoses?: readonly IAutoMovieHelperPose[],
) => void {
  const size: number = mesh.positions.length;
  const corners: ArrayLike<number> = mesh.indices ??
    Int32Array.from({ length: size / 3 }, (
    _,
    i,
  ): number => i);
  // The sum of a listed vertex, one for all of its smooth copies, and -1 at a
  // point that no listed vertex stands on.
  const smooth: Int32Array = resolveSmoothVertices(mesh);
  const slots: Int32Array = new Int32Array(size / 3).fill(-1);
  for (let i: number = 0; i < vertices.length; ++i)
    slots[smooth[vertices[i]!]!] = i;
  const faces: number[] = [];
  const owners: number[] = [];
  // Corners that stand under a face and are not listed themselves.
  const near: Uint8Array = new Uint8Array(slots.length);
  for (let t: number = 0; t < corners.length; t += 3) {
    const [a, b, c]: readonly [number, number, number] = [
      corners[t]!,
      corners[t + 1]!,
      corners[t + 2]!,
    ];
    const owned: number[] = [
      slots[smooth[a]!]!,
      slots[smooth[b]!]!,
      slots[smooth[c]!]!,
    ];
    if (owned.every((slot): boolean => slot === -1)) continue;
    faces.push(a, b, c);
    owners.push(...owned);
    near[a] = 1;
    near[b] = 1;
    near[c] = 1;
  }
  for (const v of vertices) near[v] = 0;
  const triangles: Int32Array = Int32Array.from(faces);
  const targets: Int32Array = Int32Array.from(owners);
  const rim: Int32Array = Int32Array.from(
    [...near.keys()].filter((v): boolean => near[v] === 1),
  );

  const evaluate: ReturnType<typeof prepareSkinEvaluation> = prepareSkinEvaluation(
    mesh,
    rest,
    helpers,
  );
  const points: Float64Array = new Float64Array(size);
  const sums: Float64Array = new Float64Array(3 * vertices.length);
  const blends: Float64Array = new Float64Array(9 * vertices.length);
  const rigid: boolean = mesh.skin!.method === "dual-quaternion";
  const back: Float64Array = new Float64Array(3);

  return (posed, offsets, out, helperPoses): void => {
    const read: ReturnType<typeof evaluate> = evaluate(
      posed,
      helperPoses,
      undefined,
      offsets,
    );
    if (rigid) read(vertices, undefined, points, undefined, blends);
    else read(vertices, blends, points);
    read(rim, undefined, points);
    sums.fill(0);
    for (let t: number = 0; t < triangles.length; t += 3) add(t);
    for (let i: number = 0; i < vertices.length; ++i) {
      const sum: number = 3 * slots[smooth[vertices[i]!]!]!;
      back.fill(0);
      restoreSkinOffset(
        blends,
        9 * i,
        sums[sum]!,
        sums[sum + 1]!,
        sums[sum + 2]!,
        back,
        0,
      );
      const [x, y, z]: readonly number[] = [back[0]!, back[1]!, back[2]!];
      const length: number = Math.sqrt(x! * x! + y! * y! + z! * z!);
      if (length === 0) continue;
      const at: number = 3 * vertices[i]!;
      for (let k: number = 0; k < 3; ++k) out[at + k] = back[k]! / length;
    }
  };

  /** Add one posed face to the sums of its corners. */
  function add(t: number): void {
    const a: number = 3 * triangles[t]!;
    const b: number = 3 * triangles[t + 1]!;
    const c: number = 3 * triangles[t + 2]!;
    const [x, y, z]: readonly [number, number, number] = [
      points[a]!,
      points[a + 1]!,
      points[a + 2]!,
    ];
    const bx: number = points[b]! - x;
    const by: number = points[b + 1]! - y;
    const bz: number = points[b + 2]! - z;
    const cx: number = points[c]! - x;
    const cy: number = points[c + 1]! - y;
    const cz: number = points[c + 2]! - z;
    for (let k: number = t; k < t + 3; ++k) {
      const i: number = 3 * targets[k]!;
      if (i < 0) continue;
      sums[i] = sums[i]! + by * cz - bz * cy;
      sums[i + 1] = sums[i + 1]! + bz * cx - bx * cz;
      sums[i + 2] = sums[i + 2]! + bx * cy - by * cx;
    }
  }
}
