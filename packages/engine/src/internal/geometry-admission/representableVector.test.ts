import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { representableVector } from "./representableVector";

describe("representableVector", () => {
  test("holds for finite components up to the largest double", () => {
    assert.equal(representableVector({ x: Number.MAX_VALUE, y: -Number.MAX_VALUE, z: 0 }), true);
  });

  test("fails when any component overflows binary64", () => {
    for (const vector of [{ x: Infinity, y: 0, z: 0 }, { x: 0, y: -Infinity, z: 0 }, { x: 0, y: 0, z: Infinity }])
      assert.equal(representableVector(vector), false);
  });
});
