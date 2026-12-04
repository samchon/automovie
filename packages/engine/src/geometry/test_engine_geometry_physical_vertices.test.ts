import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  IAutoMovieMesh,
  IAutoMovieResolvedPhysicalVertices,
} from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { createPhysicalMesh } from "../../../../test/src/features/internal/createPhysicalMesh";

/**
 * `resolveMeshPhysicalVertices` maps mesh vertices to physical
 * vertices: source aliases share incidence while independent contact stays
 * distinct.
 *
 * Mesh: positions (0,0,0), (-0,0,0), (0,0,0), (1,0,0), indices 0, 1, 3.
 *
 * Scenarios:
 *
 * 1. Legacy coincidence follows the nanometre grid, signed zero included: labels
 *    "0,0,0" and "1000000000,0,0", vertices 0, 0, 0, 1.
 * 2. With explicit sources (the first two sharing a maximal safe id) the resolved
 *    vertices are 0, 0, 1, 2; editing the returned array does not change the
 *    next resolution.
 * 3. With null legacy vertices after the first, the null cohort forms its own
 *    cells: 0, 1, 1, 2.
 * 4. Two coincident vertices of domains "instance/1" (id 23) and "instance/12" (id
 *    3) stay distinct: 0, 1.
 * 5. An empty explicit population resolves to empty labels and vertices.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names grid identity, declared lineage, null cohort separation, distinct domain IDs and output ownership.
 * @evidence contracts/development/testing.md#behavioral-verification Resolves the same position buffer both by coincidence and with explicit mappings, then tests independent domains and returned array freshness.
 * @evidence contracts/development/testing.md#independent-expectations Signed zero lies in one grid cell. Explicit source equality defines the authored alias, while unrelated domain/source tuples and the separate null cohort remain distinct.
 */
export function test_engine_geometry_physical_vertices(): void {
  const positions: number[] = [0, 0, 0, -0, 0, 0, 0, 0, 0, 1, 0, 0];
  const legacy: IAutoMovieMesh = createPhysicalMesh(positions, [0, 1, 3]);
  TestValidator.equals(
    "legacy grid",
    AutoMovieEngineMath.resolveMeshPhysicalVertices(legacy),
    {
      labels: ["0,0,0", "1000000000,0,0"],
      vertices: [0, 0, 0, 1],
    },
  );
  const mesh: IAutoMovieMesh = createPhysicalMesh(
    positions,
    [0, 1, 3],
    [Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER, 7, 7],
  );
  mesh.physicalVertices!.sources[3]!.domain = "another-instance";
  const first: IAutoMovieResolvedPhysicalVertices =
    AutoMovieEngineMath.resolveMeshPhysicalVertices(mesh);
  TestValidator.equals("alias and contact", first.vertices, [0, 0, 1, 2]);
  first.vertices.fill(42);
  TestValidator.equals(
    "owned output",
    AutoMovieEngineMath.resolveMeshPhysicalVertices(mesh).vertices,
    [0, 0, 1, 2],
  );
  mesh.physicalVertices!.vertices = [0, null, null, null];
  TestValidator.equals(
    "null cohort",
    AutoMovieEngineMath.resolveMeshPhysicalVertices(mesh).vertices,
    [0, 1, 1, 2],
  );
  const pairs: IAutoMovieMesh = createPhysicalMesh(
    [0, 0, 0, 0, 0, 0],
    [],
    [23, 3],
  );
  pairs.physicalVertices!.sources[0]!.domain = "instance/1";
  pairs.physicalVertices!.sources[1]!.domain = "instance/12";
  TestValidator.equals(
    "pair boundaries",
    AutoMovieEngineMath.resolveMeshPhysicalVertices(pairs).vertices,
    [0, 1],
  );
  TestValidator.equals(
    "empty",
    AutoMovieEngineMath.resolveMeshPhysicalVertices({
      positions: [],
      physicalVertices: { sources: [], vertices: [] },
    }),
    { labels: [], vertices: [] },
  );
}
