import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { cross } from "./cross";
import { dot } from "./dot";

describe("cross", () => {
  test("follows the right-hand rule on the axes", () => {
    assert.deepStrictEqual(cross([1, 0, 0], [0, 1, 0]), [0, 0, 1]);
    assert.deepStrictEqual(cross([0, 1, 0], [0, 0, 1]), [1, 0, 0]);
    assert.deepStrictEqual(cross([0, 0, 1], [1, 0, 0]), [0, 1, 0]);
  });

  test("is anticommutative and orthogonal to both factors", () => {
    const a: [number, number, number] = [1, 2, 3];
    const b: [number, number, number] = [4, 5, 6];
    assert.deepStrictEqual(cross(a, b), [-3, 6, -3]);
    assert.deepStrictEqual(cross(b, a), [3, -6, 3]);
    assert.strictEqual(dot(cross(a, b), a), 0);
    assert.strictEqual(dot(cross(a, b), b), 0);
  });
});
