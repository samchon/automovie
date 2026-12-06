import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createMeshWindingQuery } from "./createMeshWindingQuery";

const CUBE_INDICES: number[] = [
  0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6, 0, 1, 5, 0, 5, 4,
  2, 6, 7, 2, 7, 3, 0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5,
];
const CUBE: number[] = Array.from({ length: 24 }, (_: unknown, at: number): number => (Math.floor(at / 3) >> at % 3) & 1);
const mesh = (positions: number[], indices: number[] | null) => ({ positions, normals: null, uvs: null, indices, skin: null });
const near = (actual: number, expected: number): void => assert.ok(Math.abs(actual - expected) <= 1e-12, actual + " vs " + expected);

describe("createMeshWindingQuery", () => {
  test("gives one octant, 1/8 of the sphere, for the axis triangle seen from the origin", () => {
    const query = createMeshWindingQuery(mesh([1, 0, 0, 0, 1, 0, 0, 0, 1], null));
    near(query([0, 0, 0]).winding, 1 / 8);
  });

  test("winds once around points inside a closed cube, not at all outside, and minus once when reversed", () => {
    const query = createMeshWindingQuery(mesh(CUBE, CUBE_INDICES));
    const inside = query([0.3, 0.6, 0.45]);
    near(inside.winding, 1);
    assert.deepEqual([inside.surface, inside.inside], [false, true]);
    const outside = query([2, -1, 0.5]);
    near(outside.winding, 0);
    assert.equal(outside.inside, false);
    const reversed = createMeshWindingQuery(mesh(CUBE, CUBE_INDICES.map((_: number, at: number): number => CUBE_INDICES[at - 2 * (at % 3) + 2]!)));
    near(reversed([0.5, 0.5, 0.5]).winding, -1);
    assert.equal(reversed([0.5, 0.5, 0.5]).inside, true);
  });

  test("reports a point on a face as surface, never inside", () => {
    const result = createMeshWindingQuery(mesh(CUBE, CUBE_INDICES))([0.5, 0.25, 0]);
    assert.deepEqual([result.surface, result.inside], [true, false]);
  });

  test("drops zero-area triangles without changing the winding", () => {
    const query = createMeshWindingQuery(mesh(CUBE, [...CUBE_INDICES, 0, 1, 1]));
    near(query([0.5, 0.5, 0.5]).winding, 1);
  });

  test("refuses an empty mesh and a point without three coordinates", () => {
    assert.throws(() => createMeshWindingQuery(mesh(CUBE, [])), /at least one triangle/);
    assert.throws(() => createMeshWindingQuery(mesh(CUBE, CUBE_INDICES))([0, 0]), /XYZ coordinates/);
  });
});
