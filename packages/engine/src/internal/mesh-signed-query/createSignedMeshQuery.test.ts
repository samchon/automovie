import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createSignedMeshQuery } from "./createSignedMeshQuery";

const CUBE_INDICES: number[] = [
  0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6, 0, 1, 5, 0, 5, 4,
  2, 6, 7, 2, 7, 3, 0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5,
];
const CUBE: number[] = Array.from({ length: 24 }, (_: unknown, at: number): number => (Math.floor(at / 3) >> at % 3) & 1);
const mesh = (positions: number[], indices: number[] | null) => ({ positions, normals: null, uvs: null, indices, skin: null });
const near = (actual: readonly number[], expected: readonly number[]): void =>
  assert.ok(actual.every((value: number, at: number): boolean => Math.abs(value - expected[at]!) <= 1e-15), actual + " vs " + expected);

describe("createSignedMeshQuery", () => {
  test("signs face distances negative inside and positive outside a closed cube", () => {
    const query = createSignedMeshQuery(mesh(CUBE, CUBE_INDICES));
    const inside = query([0.5, 0.375, 0.25]);
    assert.deepEqual([inside.distance, inside.signedDistance, inside.point, inside.normal, inside.triangle, inside.feature], [0.25, -0.25, [0.5, 0.375, 0], [0, 0, -1], 1, "face"]);
    const outside = query([0.25, 0.75, 3]);
    assert.deepEqual([outside.signedDistance, outside.point, outside.normal, outside.triangle, outside.feature], [2, [0.25, 0.75, 1], [0, 0, 1], 3, "face"]);
  });

  test("uses the summed face normal at an edge and the angle-weighted normal at a corner", () => {
    const query = createSignedMeshQuery(mesh(CUBE, CUBE_INDICES));
    const edge = query([2, 2, 0.5]);
    assert.deepEqual([edge.point, edge.feature], [[1, 1, 0.5], "edge"]);
    near([edge.distance], [Math.SQRT2]);
    near(edge.normal, [Math.SQRT1_2, Math.SQRT1_2, 0]);
    // Each face meets the corner at a right angle, so the three weights are equal.
    const corner = query([2, 2, 2]);
    assert.deepEqual([corner.point, corner.feature], [[1, 1, 1], "vertex"]);
    near([corner.signedDistance], [Math.sqrt(3)]);
    near(corner.normal, [1 / Math.sqrt(3), 1 / Math.sqrt(3), 1 / Math.sqrt(3)]);
  });

  test("answers independently of the previous query that seeds the search", () => {
    const fresh = createSignedMeshQuery(mesh(CUBE, CUBE_INDICES))([0.9, 0.2, 0.6]);
    const query = createSignedMeshQuery(mesh(CUBE, CUBE_INDICES));
    query([0.25, 0.75, 3]);
    assert.deepEqual(query([0.9, 0.2, 0.6]), fresh);
  });

  test("admits an open sheet only when asked and reports its rim", () => {
    const sheet = mesh([0, 0, 0, 1, 0, 0, 0, 1, 0], null);
    assert.throws(() => createSignedMeshQuery(sheet), /paired oppositely wound edges/);
    const query = createSignedMeshQuery(sheet, { boundary: "open" });
    const above = query([0.25, 0.25, 1]);
    assert.deepEqual([above.signedDistance, above.boundary], [1, false]);
    const beyond = query([-1, -1, 0]);
    assert.deepEqual([beyond.feature, beyond.boundary], ["vertex", true]);
    near([beyond.distance], [Math.SQRT2]);
  });

  test("refuses inconsistent winding, collinear triangles and fans joined at one vertex", () => {
    assert.throws(() => createSignedMeshQuery(mesh(CUBE, [0, 3, 2, ...CUBE_INDICES.slice(3)])), /paired oppositely wound edges/);
    assert.throws(() => createSignedMeshQuery(mesh([0, 0, 0, 1, 0, 0, 2, 0, 0], null), { boundary: "open" }), /nonzero normals/);
    // Two closed tetrahedra, one the point mirror of the other, share only the origin.
    const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, -1, 0, 0, 0, -1, 0, 0, 0, -1];
    const indices: number[] = [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3, 0, 4, 5, 0, 6, 4, 0, 5, 6, 4, 6, 5];
    assert.throws(() => createSignedMeshQuery(mesh(positions, indices)), /disconnected surface fans/);
  });

  test("refuses an empty surface, a point without three coordinates and an overflowing extent", () => {
    assert.throws(() => createSignedMeshQuery(mesh(CUBE, [])), /nonempty surface/);
    const query = createSignedMeshQuery(mesh(CUBE, CUBE_INDICES));
    assert.throws(() => query([0, 0]), /XYZ coordinates/);
    assert.throws(() => query([1e200, 0, 0]), /must remain finite/);
  });
});
