import type {
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { prepareSkinEvaluation } from "./prepareSkinEvaluation";
import { resolveSmoothVertices } from "./resolveSmoothVertices";
import { restoreSkinOffset } from "./restoreSkinOffset";
import { subtractUnitNormals } from "./subtractUnitNormals";

/**
 * Prepare what the displacements of a pose add to the normals of a skin.
 *
 * A bend takes large corrective displacements, and the rest shape folds over
 * itself under them, so its normals say nothing about the posed surface. The
 * normals are taken where the skin is drawn, once with the displacements and once
 * without: each posed face adds its cross product to its three corners. The
 * copies of a point that a texture seam split share the faces of all of them
 * (`resolveSmoothVertices`). The difference of the two unit normals is what the
 * displacements add. It is zero where nothing round a vertex is displaced, so it
 * ends without a step. The inverse of the vertex's blend carries it back, because
 * a shader turns it by the blend itself.
 *
 * @param mesh A skinned mesh in its rest shape. Its normals tell a texture seam
 *   from a hard edge.
 * @param vertices The vertices to read. Faces round them are read whole.
 * @param rest The links at rest.
 * @returns The evaluator. It writes the additions at the listed vertices' source
 *   places in `out`. `offsets` are the pose's displacements
 *   (`prepareSkinOffsets`).
 * @reference [three.js](https://github.com/mrdoob/three.js): vertex normals from the
 *   sum of incident face cross products
 */
export function prepareSkinNormals(
  mesh: IAutoMovieMesh,
  vertices: Int32Array,
  rest: readonly IAutoMovieResolvedBone[],
): (
  posed: readonly IAutoMovieResolvedBone[],
  offsets: Float64Array,
  out: Float64Array,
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
  );
  const points: Float64Array = new Float64Array(size);
  const none: Float64Array = new Float64Array(size);
  const sums: Float64Array = new Float64Array(3 * vertices.length);
  const plain: Float64Array = new Float64Array(3 * vertices.length);
  const blends: Float64Array = new Float64Array(9 * vertices.length);
  const back: Float64Array = new Float64Array(3);

  return (posed, offsets, out): void => {
    shade(posed, none, plain);
    shade(posed, offsets, sums, blends);
    for (let i: number = 0; i < sums.length; i += 3)
      subtractUnitNormals(sums, plain, i);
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
      out.set(back, 3 * vertices[i]!);
    }
  };

  /** Sum the faces round each listed vertex as the pose places them. */
  function shade(
    posed: readonly IAutoMovieResolvedBone[],
    offsets: Float64Array,
    into: Float64Array,
    matrices?: Float64Array,
  ): void {
    const read: ReturnType<typeof evaluate> = evaluate(
      posed,
      undefined,
      offsets,
    );
    read(vertices, matrices, points);
    read(rim, undefined, points);
    into.fill(0);
    for (let t: number = 0; t < triangles.length; t += 3) add(t, into);
  }

  /** Add one posed face to the sums of its corners. */
  function add(t: number, into: Float64Array): void {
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
      into[i] = into[i]! + by * cz - bz * cy;
      into[i + 1] = into[i + 1]! + bz * cx - bx * cz;
      into[i + 2] = into[i + 2]! + bx * cy - by * cx;
    }
  }
}
