import type { IAutoMovieBuiltSpace } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { shellSection } from "./shellSection";

/** The unit corner tetrahedron, with one triple naming a missing vertex. */
const TETRAHEDRON: IAutoMovieBuiltSpace = {
  id: "corner",
  kind: "room",
  parent: null,
  cells: [],
  shell: {
    vertices: [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
    ],
    triangles: [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3, 9, 9, 9],
  },
};

void test("cuts each crossing face to one segment and drops a face below the cut", (): void => {
  assert.deepEqual(shellSection(TETRAHEDRON, 0.5), [
    { from: { x: 0, y: 0.5, z: 0 }, to: { x: 0.5, y: 0.5, z: 0 } },
    { from: { x: 0, y: 0.5, z: 0.5 }, to: { x: 0, y: 0.5, z: 0 } },
    { from: { x: 0.5, y: 0.5, z: 0 }, to: { x: 0, y: 0.5, z: 0.5 } },
  ]);
});

void test("keeps a face touching the cut at a vertex and drops one lying in it", (): void => {
  assert.deepEqual(shellSection(TETRAHEDRON, 1), [
    { from: { x: 0, y: 1, z: 0 }, to: { x: 0, y: 1, z: 0 } },
    { from: { x: 0, y: 1, z: 0 }, to: { x: 0, y: 1, z: 0 } },
    { from: { x: 0, y: 1, z: 0 }, to: { x: 0, y: 1, z: 0 } },
  ]);
  assert.equal(shellSection(TETRAHEDRON, 0).length, 3);
});
