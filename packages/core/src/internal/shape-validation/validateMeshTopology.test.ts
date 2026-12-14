import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieConstraintValidation, IAutoMovieConstraintViolation, IAutoMovieMesh } from "@automovie/interface";

import { hasViolation } from "../test/archetypes/hasViolation";
import { violationCount } from "../test/archetypes/violationCount";
import { validateMeshTopology } from "./validateMeshTopology";

// A unit tetrahedron wound outward: every edge appears once in each direction.
const TETRA_POSITIONS: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1];
const TETRA: number[] = [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3];
const mesh = (positions: number[], indices: number[] | null): IAutoMovieMesh => ({ positions, normals: null, uvs: null, indices, skin: null });

/** The unit square's corners v0..v3 at z = 0 and v4 = (0, 0, 1). */
const P: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 0, 0, 1];

function says(result: IAutoMovieConstraintValidation, word: string): boolean {
  return result.success === false && result.errors.some((v: IAutoMovieConstraintViolation): boolean => v.expected.includes(word));
}

function pass(label: string, mesh: IAutoMovieMesh, expectClosed: boolean = false): void {
  assert.deepEqual(validateMeshTopology({ mesh, expectClosed }), { success: true, value: null }, label);
}

describe("validateMeshTopology", (): void => {
  test("passes two triangles sharing an edge oppositely and reports their open edges when closure is expected", (): void => {
    const pair: IAutoMovieMesh = mesh(P.slice(0, 12), [0, 1, 2, 1, 3, 2]);
    pass("open pair", pair);
    assert.ok(hasViolation(validateMeshTopology({ mesh: pair, expectClosed: true }), "topology", "$input.indices"));
  });

  test("refuses a third triangle on an edge and two that wind a shared edge alike", (): void => {
    const fin: IAutoMovieMesh = mesh(P, [0, 1, 2, 1, 0, 3, 0, 1, 4]);
    assert.ok(says(validateMeshTopology({ mesh: fin }), "2-manifold"));
    assert.ok(hasViolation(validateMeshTopology({ mesh: fin }), "topology", "$input.indices"));
    assert.ok(hasViolation(validateMeshTopology({ mesh: fin, path: "$mesh" }), "topology", "$mesh.indices"));
    assert.ok(says(validateMeshTopology({ mesh: mesh(P.slice(0, 12), [0, 1, 2, 0, 1, 3]) }), "flipped"));
  });

  test("skips a triangle with a repeated vertex and leaves malformed buffers to admission", (): void => {
    pass("degenerate", mesh(P, [0, 1, 2, 3, 3, 4]));
    pass("soup", mesh(P.slice(0, 9), null));
    pass("empty", mesh([], []));
    pass("index 9", mesh(P.slice(0, 9), [0, 1, 9]));
    pass("index -1", mesh(P.slice(0, 9), [0, 1, -1]));
    pass("two indices", mesh(P.slice(0, 9), [0, 1]));
    pass("ragged positions", mesh([0, 0, 0, 1], null));
  });

  test("reports an unresolvable physical vertex table at its path", (): void => {
    const create = (): IAutoMovieMesh => ({
      ...mesh([0, 0, 0, 1, 0, 0, 0, 1, 0], [0, 1, 2]),
      physicalVertices: { sources: [0, 1, 2].map((id: number) => ({ domain: "fixture", id })), vertices: [0, 1, 2] },
    });
    assert.deepEqual(validateMeshTopology({ mesh: create() }), { success: true, value: null });
    const mutations: ((target: IAutoMovieMesh) => void)[] = [
      (target) => { target.positions.pop(); },
      (target) => { target.physicalVertices!.vertices.pop(); },
      (target) => { target.physicalVertices!.sources[0]!.id = -1; },
      (target) => { target.physicalVertices!.sources[0]!.id = Number.MAX_SAFE_INTEGER + 1; },
      (target) => { target.physicalVertices!.vertices[0] = 3; },
      (target) => { target.physicalVertices!.vertices[1] = 0; },
    ];
    for (const apply of mutations) {
      const target: IAutoMovieMesh = create();
      apply(target);
      const validation = validateMeshTopology({ mesh: target, path: "$model.mesh" });
      assert.ok(!validation.success);
      assert.ok(validation.errors.some(({ path }) => path === "$model.mesh.physicalVertices"));
    }
  });

  test("welds per-face corners of a closed shell before judging it", (): void => {
    // The tetrahedron with every face carrying its own three corners.
    const corners: number[] = TETRA.flatMap((vertex: number): number[] => TETRA_POSITIONS.slice(3 * vertex, 3 * vertex + 3));
    pass("welded tetrahedron", mesh(corners, TETRA.map((_: number, at: number): number => at)), true);
    const exposed = validateMeshTopology({ mesh: mesh(TETRA_POSITIONS, TETRA.slice(0, 9)), expectClosed: true });
    assert.ok(hasViolation(exposed, "topology", "$input.indices") && violationCount(exposed) === 3, "three open edges");
  });

  test("succeeds for a closed shell and treats closure as optional by default", (): void => {
    assert.equal(validateMeshTopology({ mesh: mesh(TETRA_POSITIONS, TETRA) }).success, true);
    assert.equal(validateMeshTopology({ mesh: mesh(TETRA_POSITIONS, TETRA.slice(0, 9)) }).success, true);
  });

  test("fails an open shell at the indices of the given path when closure is expected", (): void => {
    const result = validateMeshTopology({ mesh: mesh(TETRA_POSITIONS, TETRA.slice(0, 9)), path: "$m", expectClosed: true });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ kind, path }) => [kind, path]), [
      ["topology", "$m.indices"],
      ["topology", "$m.indices"],
      ["topology", "$m.indices"],
    ]);
  });
});
