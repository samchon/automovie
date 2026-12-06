import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitSubdivisionCage } from "./admitSubdivisionCage";
import { refineSubdivisionPoints } from "./refineSubdivisionPoints";

// Cube cage [-1, 1]^3: vertex i sits at (x, y, z) from bits 0, 1 and 2 of i; quads wind outward.
const CUBE_POSITIONS: number[] = Array.from({ length: 24 }, (_: unknown, at: number): number => 2 * ((Math.floor(at / 3) >> at % 3) & 1) - 1);
const CUBE_FACES: number[][] = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]];
const near = (actual: readonly number[], expected: readonly number[], tolerance: number = 1e-15): void =>
  assert.ok(actual.length === expected.length && actual.every((value: number, at: number): boolean => Math.abs(value - expected[at]!) <= tolerance), actual + " vs " + expected);

describe("refineSubdivisionPoints", () => {
  test("refines the cube to face centres, (3/4, 3/4, 0) edge points and 5/9 corners", () => {
    const { topology, positions } = admitSubdivisionCage({ positions: CUBE_POSITIONS, faces: CUBE_FACES });
    const { points, masks } = refineSubdivisionPoints(topology, positions);
    assert.equal(points.length, 3 * (8 + 12 + 6));
    near(points.slice(60), [0, 0, -1, 0, 0, 1, 0, -1, 0, 0, 1, 0, -1, 0, 0, 1, 0, 0]);
    // Edge 0 joins vertices 0 and 2 between the -z and -x faces.
    near(points.slice(24, 27), [-0.75, 0, -0.75]);
    for (let v: number = 0; v < 8; ++v)
      near(points.slice(3 * v, 3 * v + 3), CUBE_POSITIONS.slice(3 * v, 3 * v + 3).map((x: number): number => (5 / 9) * x));
    assert.deepEqual(masks[0], { vertex: 1 / 3, edges: [1 / 9, 1 / 9, 1 / 9], faces: [1 / 9, 1 / 9, 1 / 9] });
  });

  test("splits boundary edges at their midpoints and moves a two-edge boundary corner by the crease mask", () => {
    const { topology, positions } = admitSubdivisionCage({ positions: [0, 0, 0, 2, 0, 0, 2, 2, 0, 0, 2, 0], faces: [[0, 1, 2, 3]] });
    const { points } = refineSubdivisionPoints(topology, positions);
    // Corner (0, 0): 3/4 of itself plus 1/8 of (2, 0) and of (0, 2).
    assert.deepEqual(points, [0.25, 0.25, 0, 1.75, 0.25, 0, 1.75, 1.75, 0, 0.25, 1.75, 0, 1, 0, 0, 2, 1, 0, 1, 2, 0, 0, 1, 0, 1, 1, 0]);
  });

  test("refuses an edge sum that overflows", () => {
    const { topology } = admitSubdivisionCage({ positions: CUBE_POSITIONS, faces: CUBE_FACES });
    assert.throws(() => refineSubdivisionPoints(topology, CUBE_POSITIONS.map((x: number): number => 1e308 * x)), /must remain finite/);
  });
});
