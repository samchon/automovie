import { resolveMeshPhysicalVertices } from "./resolveMeshPhysicalVertices";
import {
  IAutoMovieMesh,
  type IAutoMovieResolvedPhysicalVertices,
} from "@automovie/interface";
import { AutoMovieEngineGeometry } from "../../../geometry/AutoMovieEngineGeometry";

/*
 * Prepare whether a list holds the same elements in the same order.
 */
function prepareEqual<T>(
  expected: readonly T[],
): (actual: readonly T[]) => boolean {
  return (actual: readonly T[]): boolean => {
    let equal: boolean = expected.length === actual.length;
    for (let index: number = 0; equal && index < expected.length; index++)
      equal = expected[index] === actual[index];
    return equal;
  };
}

interface ICreateMeshPhysicalPartitionMatcherCaptureResult {
  indices: number[];
  vertices: number[];
  sources: (string | null)[];
  degenerate: number[];
}

interface ICreateMeshPhysicalPartitionMatcherExpected {
  indices: number[];
  vertices: number[];
  sources: (string | null)[];
  degenerate: number[];
}

interface ICreateMeshPhysicalPartitionMatcherActual {
  indices: number[];
  vertices: number[];
  sources: (string | null)[];
  degenerate: number[];
}

/**
 * Capture mesh connectivity, physical source meaning and the legacy partition
 * before reusing an earlier topology admission. Source aliases still need
 * current-grid agreement; legacy vertices are rewelded on every candidate.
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
  ): ICreateMeshPhysicalPartitionMatcherCaptureResult {
    if (input.positions.length % 3 !== 0)
      throw new Error(
        "A mesh physical partition needs positions in whole xyz triples.",
      );
    const indices: number[] = AutoMovieEngineGeometry.triangleIndicesOf(
      input,
      "mesh physical partition",
    ).slice();
    const resolved: IAutoMovieResolvedPhysicalVertices =
      resolveMeshPhysicalVertices(input);
    const degenerate: number[] =
      AutoMovieEngineGeometry.weldedDegenerateTriangles(input);
    const sources: (string | null)[] = resolved.vertices.map(
      (identity: number, vertex: number): string | null =>
        input.physicalVertices === undefined ||
        input.physicalVertices.vertices[vertex] === null
          ? null
          : resolved.labels[identity],
    );
    return { indices, vertices: resolved.vertices, sources, degenerate };
  }
  const expected: ICreateMeshPhysicalPartitionMatcherExpected = capture(mesh);
  const sameIndices: (indices: readonly number[]) => boolean = prepareEqual(
    expected.indices,
  );
  const sameVertices: (vertices: readonly number[]) => boolean = prepareEqual(
    expected.vertices,
  );
  const sameSources: (sources: readonly (string | null)[]) => boolean =
    prepareEqual(expected.sources);
  const sameDegenerate: (triangles: readonly number[]) => boolean =
    prepareEqual(expected.degenerate);
  return (candidate: IAutoMovieMesh): boolean => {
    try {
      const actual: ICreateMeshPhysicalPartitionMatcherActual =
        capture(candidate);
      return (
        sameIndices(actual.indices) &&
        sameVertices(actual.vertices) &&
        sameSources(actual.sources) &&
        sameDegenerate(actual.degenerate)
      );
    } catch {
      return false;
    }
  };
}
