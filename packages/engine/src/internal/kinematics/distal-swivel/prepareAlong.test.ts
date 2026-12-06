import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareAlong } from "./prepareAlong";

// A direction swinging about +z from +x: (cos s, sin s, 1/2).
const ZERO = { x: 1, y: 0, z: 0.5 };
const QUARTER = { x: 0, y: 1, z: 0.5 };
const HALF = { x: -1, y: 0, z: 0.5 };

describe("prepareAlong", () => {
  test("fits a + b cos s + c sin s to the signed reading along the axis", () => {
    // Along (1, 1, 2): cos s + sin s + 1.
    assert.deepEqual(prepareAlong(1, { x: 1, y: 1, z: 2 })(ZERO, QUARTER, HALF), { a: 1, b: 1, c: 1 });
  });

  test("negates every term for the opposite sense", () => {
    // Along -x: -cos s. Zero terms may carry either sign, so compare by value.
    const { a, b, c } = prepareAlong(-1, { x: 1, y: 0, z: 0 })(ZERO, QUARTER, HALF);
    assert.ok(a === 0 && b === -1 && c === 0);
  });
});
