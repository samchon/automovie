import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateTriangleIndices } from "./validateTriangleIndices";

describe("validateTriangleIndices", () => {
  test("admits whole triangles over the vertex range, repeats included", () => {
    validateTriangleIndices([0, 1, 2, 2, 2, 0], 3, "Mesh");
    validateTriangleIndices([], 0, "Mesh");
  });

  test("refuses partial triangles and indices outside the range or between integers", () => {
    assert.throws(() => validateTriangleIndices([0, 1], 3, "Mesh"), /Mesh needs triangle indices in threes/);
    for (const index of [-1, 3, 1.5])
      assert.throws(() => validateTriangleIndices([0, 1, index], 3, "Mesh"), /Mesh indexes a vertex the mesh does not carry/);
  });
});
