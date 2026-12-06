import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { similarity } from "./similarity";

function matrix(x: number[], y: number[], z: number[]): number[] {
  return [...x, 0, ...y, 0, ...z, 0, 0, 0, 0, 1];
}

test("admits rotations, mirrors and uniform scales", () => {
  assert.equal(similarity(matrix([0, 0, -2], [0, 2, 0], [2, 0, 0])), true);
  assert.equal(similarity(matrix([-1, 0, 0], [0, 1, 0], [0, 0, 1])), true);
});

test("refuses a shear or an unequal scale beyond the axis tolerance", () => {
  assert.equal(similarity(matrix([1, 0, 0], [0, 2, 0], [0, 0, 1])), false);
  assert.equal(similarity(matrix([1, 0, 0], [0.1, 1, 0], [0, 0, 1])), false);
  assert.equal(similarity(matrix([1, 0, 0], [1e-12, 1, 0], [0, 0, 1])), true);
});
