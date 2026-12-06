import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { groundImprintBoundsOverlap } from "./groundImprintBoundsOverlap";

const box = (left: number, right: number, near: number, far: number) => ({ left, right, near, far });

describe("groundImprintBoundsOverlap", () => {
  test("is true only for shared interior area", () => {
    assert.equal(groundImprintBoundsOverlap(box(0, 2, 0, 2), box(1, 3, 1, 3)), true);
    assert.equal(groundImprintBoundsOverlap(box(0, 2, 0, 2), box(2, 3, 0, 2)), false);
    assert.equal(groundImprintBoundsOverlap(box(0, 2, 0, 2), box(0, 2, 3, 4)), false);
  });
});
