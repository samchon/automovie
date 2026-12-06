import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { delaunayFace } from "./delaunayFace";

describe("delaunayFace", () => {
  test("keeps the given order and sorts the corners", () => {
    assert.deepStrictEqual(delaunayFace(5, 1, 3), {
      corners: [5, 1, 3],
      low: 1,
      middle: 3,
      high: 5,
    });
  });

  test("gives one sorted key to every order of the same corners", () => {
    const a = delaunayFace(2, 7, 4);
    const b = delaunayFace(7, 4, 2);
    assert.deepStrictEqual([a.low, a.middle, a.high], [b.low, b.middle, b.high]);
  });
});
