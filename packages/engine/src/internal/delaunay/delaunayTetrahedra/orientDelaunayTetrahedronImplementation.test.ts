import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { orientDelaunayTetrahedronImplementation } from "./orientDelaunayTetrahedronImplementation";

const points = [
  { x: 0, y: 0, z: 0 },
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];

describe("orientDelaunayTetrahedronImplementation", () => {
  test("keeps a positively oriented tetrahedron as given", () => {
    const t: [number, number, number, number] = [0, 1, 2, 3];
    assert.equal(orientDelaunayTetrahedronImplementation(points, t), t);
  });

  test("swaps the first two corners of a negative one", () => {
    assert.deepStrictEqual(
      orientDelaunayTetrahedronImplementation(points, [1, 0, 2, 3]),
      [0, 1, 2, 3],
    );
  });
});
