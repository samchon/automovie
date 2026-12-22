import { AutoMovieGeometryConvexHullOperations } from "@automovie/geometry";
import type {
  IAutoMovieHumanTongueRest,
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanTongueHullGuard } from "./IHumanTongueHullGuard";
import type { IHumanTongueHullGuardResult } from "./IHumanTongueHullGuardResult";
import type { IHumanTongueHullPiece } from "./IHumanTongueHullPiece";

/**
 * Longitudinal station bands partitioning the procedural tongue into three
 * overlapping anatomical convex pieces (`tongue_back`, `tongue_middle`,
 * `tongue_tip`) strictly from `IAutoMovieHumanTongueRest` (never fixed vertex
 * indices). Overlap across piece seams prevents interior clefts when the
 * blade flexes or curls.
 */
const PIECE_BANDS: readonly (readonly [
  IHumanTongueHullPiece["name"],
  number,
  number,
])[] = [
  ["tongue_back", -Infinity, 0.42],
  ["tongue_middle", 0.33, 0.72],
  ["tongue_tip", 0.65, Infinity],
];

/**
 * Prepare a 3-piece deformed convex-hull broad-phase guard for a procedural
 * tongue mesh at rest.
 *
 * Builds each anatomical piece's rest convex hull once using
 * `AutoMovieGeometryConvexHullOperations.buildPhysicalHullFaces` and evaluates
 * posed deformations via `evaluateDeformedConvexHullSdf` without rerunning
 * Quickhull.
 *
 * Upstream reference: `google/GNM@786bc242b0c3` (Apache-2.0),
 * `gnm/prediction/fitter/losses/convex_hull.py:124-215`.
 *
 * @param restPositions Rest tongue mesh positions in metres, packed xyz.
 * @param tongue Rest tongue parameterization in millimetres.
 * @returns Prepared 3-piece broad-phase hull guard.
 */
export function prepareHumanTongueHullGuard(
  restPositions: ArrayLike<number>,
  tongue: Pick<IAutoMovieHumanTongueRest, "back" | "tip">,
): IHumanTongueHullGuard {
  const vertexCount: number = (restPositions.length / 3) | 0;
  const span: number = tongue.tip - tongue.back;
  const invSpan: number = span > 0 ? 1 / span : 0;

  const pieces: IHumanTongueHullPiece[] = PIECE_BANDS.map(
    ([name, minShare, maxShare]): IHumanTongueHullPiece => {
      const points: IAutoMovieVector3[] = [];
      const pointToVertex: Map<IAutoMovieVector3, number> = new Map();
      for (let v: number = 0; v < vertexCount; ++v) {
        const o: number = 3 * v;
        const x: number = restPositions[o]!;
        const share: number = (1000 * x - tongue.back) * invSpan;
        if (share < minShare || share > maxShare) continue;
        const p: IAutoMovieVector3 = {
          x,
          y: restPositions[o + 1]!,
          z: restPositions[o + 2]!,
        };
        points.push(p);
        pointToVertex.set(p, v);
      }
      if (points.length < 4) {
        return {
          name,
          vertexCount: points.length,
          hull: {
            hullTriangles: new Int32Array(0),
            hullVertexIndices: new Int32Array(0),
          },
        };
      }
      const built: IAutoMoviePhysicalHullFaces.IHull =
        AutoMovieGeometryConvexHullOperations.buildPhysicalHullFaces(
          points,
          false,
        );
      const triangles: number[] = [];
      const uniqueSet: Set<number> = new Set();
      for (let fi: number = 0; fi < built.faces.length; ++fi) {
        const loop: readonly IAutoMovieVector3[] = built.faces[fi]!.loop;
        if (loop.length < 3) continue;
        const i0: number = pointToVertex.get(loop[0]!)!;
        uniqueSet.add(i0);
        for (let k: number = 1; k + 1 < loop.length; ++k) {
          const i1: number = pointToVertex.get(loop[k]!)!;
          const i2: number = pointToVertex.get(loop[k + 1]!)!;
          uniqueSet.add(i1);
          uniqueSet.add(i2);
          triangles.push(i0, i1, i2);
        }
      }
      const unique: Int32Array = Int32Array.from(uniqueSet).sort();
      return {
        name,
        vertexCount: points.length,
        hull: {
          hullTriangles: Int32Array.from(triangles),
          hullVertexIndices: unique,
        },
      };
    },
  );

  const tuple: readonly [
    IHumanTongueHullPiece,
    IHumanTongueHullPiece,
    IHumanTongueHullPiece,
  ] = [pieces[0]!, pieces[1]!, pieces[2]!];

  function evaluate(
    deformedTongueVertices: Float64Array | Float32Array,
    queryPoints: Float64Array | Float32Array,
    clearance: number = 0,
  ): IHumanTongueHullGuardResult {
    const queryCount: number = (queryPoints.length / 3) | 0;
    const backRes = AutoMovieGeometryConvexHullOperations.evaluateDeformedConvexHullSdf({
      hull: tuple[0].hull,
      vertices: deformedTongueVertices,
      queryPoints,
    });
    const middleRes = AutoMovieGeometryConvexHullOperations.evaluateDeformedConvexHullSdf({
      hull: tuple[1].hull,
      vertices: deformedTongueVertices,
      queryPoints,
    });
    const tipRes = AutoMovieGeometryConvexHullOperations.evaluateDeformedConvexHullSdf({
      hull: tuple[2].hull,
      vertices: deformedTongueVertices,
      queryPoints,
    });

    const distances: Float64Array = new Float64Array(queryCount);
    let minimumDistance: number = Infinity;
    let contactCount: number = 0;

    for (let q: number = 0; q < queryCount; ++q) {
      let best: number = Infinity;
      if (!backRes.allDegenerate) {
        const d: number = backRes.distances[q]!;
        if (d < best) best = d;
      }
      if (!middleRes.allDegenerate) {
        const d: number = middleRes.distances[q]!;
        if (d < best) best = d;
      }
      if (!tipRes.allDegenerate) {
        const d: number = tipRes.distances[q]!;
        if (d < best) best = d;
      }
      distances[q] = best;
      if (best < minimumDistance) minimumDistance = best;
      if (best < clearance) ++contactCount;
    }

    return {
      distances,
      pieceDistances: {
        tongue_back: backRes.distances,
        tongue_middle: middleRes.distances,
        tongue_tip: tipRes.distances,
      },
      minimumDistance,
      contactCount,
    };
  }

  return { pieces: tuple, evaluate };
}
