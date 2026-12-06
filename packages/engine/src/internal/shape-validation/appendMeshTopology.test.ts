import type { IAutoMovieMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { appendMeshTopology } from "./appendMeshTopology";

// A unit tetrahedron wound outward: every edge appears once in each direction.
const TETRA_POSITIONS: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1];
const TETRA: number[] = [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3];
const mesh = (positions: number[], indices: number[] | null): IAutoMovieMesh => ({ positions, normals: null, uvs: null, indices, skin: null });
const run = (target: IAutoMovieMesh, closed: boolean): string[] => {
  const collector = new AutoMovieEngineViolationCollector();
  appendMeshTopology(target, "$m", collector, closed);
  return collector.items.map(({ expected }) => expected.split(",")[0]!);
};

describe("appendMeshTopology", (): void => {
  test("admits a closed consistently wound tetrahedron", (): void => {
    assert.deepEqual(run(mesh(TETRA_POSITIONS, TETRA), true), []);
  });

  test("reports the three boundary edges of an open shell only when closure is expected", (): void => {
    const open = mesh(TETRA_POSITIONS, TETRA.slice(0, 9));
    assert.deepEqual(run(open, false), []);
    assert.equal(run(open, true).length, 3);
  });

  test("reports each directed edge a flipped face repeats", (): void => {
    const flipped = mesh(TETRA_POSITIONS, [...TETRA.slice(0, 9), 1, 3, 2]);
    assert.equal(run(flipped, false).length, 3);
  });

  test("reports an edge shared by three triangles and its repeated direction", (): void => {
    const fan = mesh([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1], [0, 1, 2, 1, 0, 3, 0, 1, 4]);
    const findings = run(fan, false);
    assert.equal(findings.length, 2);
    assert.ok(findings[0]!.startsWith("a 2-manifold mesh edge"));
    assert.ok(findings[1]!.startsWith("triangles adjacent on an edge"));
  });

  test("ignores coordinate-collapsed triangles and leaves malformed buffers to other checks", (): void => {
    // Vertex 4 duplicates vertex 0, so triangle (0, 4, 1) collapses after welding.
    assert.deepEqual(run(mesh([...TETRA_POSITIONS, 0, 0, 0], [0, 4, 1]), true), []);
    assert.deepEqual(run(mesh(TETRA_POSITIONS, [0, 1, 9]), true), []);
    assert.deepEqual(run(mesh(TETRA_POSITIONS, [0, 1]), true), []);
  });
});
