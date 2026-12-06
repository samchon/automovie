import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { blend } from "./blend";

const E: number = Math.SQRT2 - 1;

describe("blend", () => {
  test("moves a value toward the ellipse shoulder by a small weight", () => {
    assert.equal(blend(0.2, { jet: [0.25, 0, 0], complement: 0.75, active: true }), 0.2 + 0.25 * (E - 0.2));
    assert.equal(blend(0.2, { jet: [0, 0, 0], complement: 1, active: false }), 0.2);
  });

  test("keeps a large weight's complement on the value side", () => {
    assert.equal(blend(0.2, { jet: [0.75, 0, 0], complement: 0.25, active: true }), E + 0.25 * (0.2 - E));
    // A weight of one returns the ellipse shoulder exactly.
    assert.equal(blend(0.9, { jet: [1, 0, 0], complement: 0, active: true }), E);
  });
});
