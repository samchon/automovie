import type {
  IAutoMovieMesh,
  IAutoMovieResolvedPhysicalVertices,
  IAutoMovieWeldMeshVertices,
} from "@automovie/interface";

import { collapsedTriangleOrdinals } from "../collapsedTriangleOrdinals";
import { triangleIndicesOf } from "../triangleIndicesOf";
import type { IMeshPhysicalPartitionCapture } from "./IMeshPhysicalPartitionCapture";
import { prepareSameSequence } from "./prepareSameSequence";
import { resolveMeshPhysicalVertices } from "./resolveMeshPhysicalVertices";
import { weldMeshVertices } from "./weldMeshVertices";

/**
 * Capture mesh connectivity, physical source meaning and the position partition
 * before reusing an earlier topology admission. Source aliases still need
 * one current point; vertices known by position are rewelded on every candidate.
 * Coordinate-collapsed face ordinals are also captured: a formerly redundant
 * triangle becoming active changes incidence even with fixed source
 * identities. A source ID/domain mutation invalidates reuse even if incidence
 * is unchanged. Absolute positions and source-table numbering may change
 * without changing these facts. Capture owns its arrays, so later caller
 * mutations cannot rewrite its expectation. This matcher does not admit the
 * initial topology or certify any geometry, area, material, normal or
 * intersection.
 *
 * Invalid capture throws; malformed candidates return false for ordinary
 * validation rather than reusing a cached verdict. XYZ units are metres.
 */
export function createMeshPhysicalPartitionMatcher(
  mesh: IAutoMovieMesh,
): (candidate: IAutoMovieMesh) => boolean {
  function capture(
    input: IAutoMovieMesh,
    indices: number[],
  ): IMeshPhysicalPartitionCapture {
    // Different physical sources can still collapse to one position.
    const welded: IAutoMovieWeldMeshVertices.IResult =
      weldMeshVertices(input.positions, true);
    const resolved: IAutoMovieResolvedPhysicalVertices =
      resolveMeshPhysicalVertices(input, welded);
    const degenerate: number[] = collapsedTriangleOrdinals(indices, welded.vertices);
    const sources: (string | null)[] = resolved.vertices.map(
      (identity: number, vertex: number): string | null =>
        input.physicalVertices === undefined ||
        input.physicalVertices.vertices[vertex] === null
          ? null
          : resolved.labels[identity],
    );
    return { indices, vertices: resolved.vertices, sources, degenerate };
  }
  const expected: IMeshPhysicalPartitionCapture = capture(
    mesh,
    Array.from(triangleIndicesOf(mesh, "mesh physical partition")),
  );
  const sameIndices: (indices: ArrayLike<number>) => boolean =
    prepareSameSequence(expected.indices);
  const sameVertices: (vertices: readonly number[]) => boolean =
    prepareSameSequence(expected.vertices);
  const sameSources: (sources: readonly (string | null)[]) => boolean =
    prepareSameSequence(expected.sources);
  const sameDegenerate: (triangles: readonly number[]) => boolean =
    prepareSameSequence(expected.degenerate);
  return (candidate: IAutoMovieMesh): boolean => {
    try {
      if (candidate.positions.length !== 3 * expected.vertices.length) return false;
      // The reference already proves range and triplet alignment. An
      // unindexed candidate has consecutive corner ordinals.
      if (candidate.indices === null || candidate.indices === undefined) {
        if (expected.indices.length !== expected.vertices.length) return false;
        for (let i: number = 0; i < expected.indices.length; ++i)
          if (expected.indices[i] !== i) return false;
      } else if (!sameIndices(candidate.indices)) return false;
      const actual: IMeshPhysicalPartitionCapture =
        capture(candidate, expected.indices);
      return (
        sameVertices(actual.vertices) &&
        sameSources(actual.sources) &&
        sameDegenerate(actual.degenerate)
      );
    } catch {
      return false;
    }
  };
}
