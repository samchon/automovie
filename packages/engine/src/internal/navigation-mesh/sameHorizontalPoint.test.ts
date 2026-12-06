import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sameHorizontalPoint } from "./sameHorizontalPoint";

describe("sameHorizontalPoint", () => {
  test("compares X and Z exactly and ignores height", () => {
    assert.equal(sameHorizontalPoint({ x: 1, y: 0, z: 2 }, { x: 1, y: 9, z: 2 }), true);
    assert.equal(sameHorizontalPoint({ x: 1, y: 0, z: 2 }, { x: 1, y: 0, z: 2 + 2 ** -51 }), false);
    assert.equal(sameHorizontalPoint({ x: 0.1 + 0.2, y: 0, z: 0 }, { x: 0.3, y: 0, z: 0 }), false);
  });
});
