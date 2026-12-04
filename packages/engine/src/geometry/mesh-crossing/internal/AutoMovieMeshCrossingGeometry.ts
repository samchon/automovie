import type { IAutoMovieMesh } from "@automovie/interface";

import { AutoMovieEngineGeometry } from "../../AutoMovieEngineGeometry";
import type { IAutoMovieMeshCrossingSnapshot } from "../../../internal/mesh-crossing/IAutoMovieMeshCrossingSnapshot";
import type { IAutoMovieMeshCrossingTriangle } from "../../../internal/mesh-crossing/IAutoMovieMeshCrossingTriangle";

/*
 * Internal geometry ownership for immutable crossing snapshots and refits. The
 * public crossing class owns queries; this namespace admits complete buffers
 * and retains a copied index layout across independent world snapshots.
 */
export namespace AutoMovieMeshCrossingGeometry {
  /*
   * Admit and index one current subject without retaining its buffers.
   */
  export function index(
    mesh: IAutoMovieMesh,
  ): IAutoMovieMeshCrossingTriangle[] {
    return read(
      mesh.positions,
      AutoMovieEngineGeometry.triangleIndicesOf(
        mesh,
        "Mesh crossings (complete triangle buffers)",
      ),
    );
  }

  /*
   * Snapshot a complete resident layout and build its initial median hierarchy.
   */
  export function prepare(
    mesh: IAutoMovieMesh,
  ): IAutoMovieMeshCrossingSnapshot {
    const indices: readonly number[] = AutoMovieEngineGeometry.triangleIndicesOf(
      mesh,
      "Mesh crossings (complete triangle buffers)",
    ).slice();
    const triangles: IAutoMovieMeshCrossingTriangle[] = read(
      mesh.positions,
      indices,
    );
    return {
      positionCount: mesh.positions.length,
      indices,
      triangles,
      hierarchy:
        triangles.length === 0
          ? undefined
          : AutoMovieEngineGeometry.buildMeshQueryHierarchy([...triangles]),
    };
  }

  /*
   * Snapshot new common-frame coordinates against the fixed source index
   * layout. A wrong scalar count refuses. Source and
   * earlier snapshots remain usable.
   */
  export function withPositions(
    source: IAutoMovieMeshCrossingSnapshot,
    positions: readonly number[],
  ): IAutoMovieMeshCrossingSnapshot {
    if (positions.length !== source.positionCount)
      throw new Error(
        "Mesh crossing refit needs the original XYZ position cardinality.",
      );
    const triangles: IAutoMovieMeshCrossingTriangle[] = read(
      positions,
      source.indices,
    );
    return {
      positionCount: source.positionCount,
      indices: source.indices,
      triangles,
      hierarchy:
        source.hierarchy === undefined
          ? undefined
          : AutoMovieEngineGeometry.refitMeshQueryHierarchy(
              source.hierarchy,
              (
                triangle: IAutoMovieMeshCrossingTriangle,
              ): IAutoMovieMeshCrossingTriangle => triangles[triangle.ordinal]!,
            ),
    };
  }
}

/*
 * Admit every coordinate, then copy each addressed triple and its exact box.
 */
function read(
  positions: readonly number[],
  indices: readonly number[],
): IAutoMovieMeshCrossingTriangle[] {
  function at(vertex: number): number[] {
    return [
      positions[vertex * 3]!,
      positions[vertex * 3 + 1]!,
      positions[vertex * 3 + 2]!,
    ];
  }
  const triangles: IAutoMovieMeshCrossingTriangle[] = [];
  for (let t: number = 0; t < indices.length; t += 3) {
    const a: number[] = at(indices[t]!);
    const b: number[] = at(indices[t + 1]!);
    const c: number[] = at(indices[t + 2]!);
    const low: number[] = [0, 1, 2].map((axis: number): number =>
      Math.min(a[axis]!, b[axis]!, c[axis]!),
    );
    const high: number[] = [0, 1, 2].map((axis: number): number =>
      Math.max(a[axis]!, b[axis]!, c[axis]!),
    );
    triangles.push({
      ordinal: t / 3,
      corners: [a, b, c],
      low,
      high,

      // Half-sums retain finite partition centres when a represented extent overflows.
      centre: [0, 1, 2].map(
        (axis: number): number => low[axis]! / 2 + high[axis]! / 2,
      ),
    });
  }
  return triangles;
}
