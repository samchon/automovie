import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { flipped } from "./flipped";

describe("flipped", () => {
  test("reflects every point in order into a fresh list", () => {
    const points = [{ x: 1, y: 2, z: 3 }, { x: -4, y: 5, z: -6 }];
    const out = flipped(points);
    assert.deepStrictEqual(out, [{ x: -1, y: 2, z: 3 }, { x: 4, y: 5, z: -6 }]);
    assert.notEqual(out, points);
    assert.deepStrictEqual(points, [{ x: 1, y: 2, z: 3 }, { x: -4, y: 5, z: -6 }]);
  });

  test("keeps an empty list empty", () => {
    assert.deepStrictEqual(flipped([]), []);
  });
});
