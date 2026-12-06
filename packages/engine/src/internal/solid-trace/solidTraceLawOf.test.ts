import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidTraceLawOf } from "./solidTraceLawOf";

describe("solidTraceLawOf", () => {
  test("leaves the arc law to the walk", () => {
    assert.equal(solidTraceLawOf({ kind: "arc" }), null);
  });

  test("ties the part's phase to the parameter", () => {
    const law = solidTraceLawOf({ kind: "phase" })!;
    assert.equal(law.g([9, 9, 9], 1.5, 0.5), 1);
    assert.deepEqual(law.grad(3), [[0, 0, 0], 1]);
    assert.equal(law.gt([0, 0, 0], 3), -1);
    assert.equal(law.extra([0, 0, 0], [1, 1, 1], 3), 0);
  });

  test("measures an angle about the normal from the reference's perpendicular part", () => {
    const law = solidTraceLawOf({ kind: "angle", centre: [1, 1, 0], normal: [0, 0, 2], reference: [3, 0, 5] })!;
    for (const t of [0, 0.5, 2, -1]) {
      const p: [number, number, number] = [1 + 4 * Math.cos(t), 1 + 4 * Math.sin(t), 7];
      assert(Math.abs(law.g(p, 0, t)) < 1e-12);
      assert(Math.abs(law.angle(p) - t) < 1e-12);
      // d g / d t on the ray at radius 4 is minus the radius.
      assert(Math.abs(law.gt(p, t) + 4) < 1e-12);
    }
  });

  test("refuses a zero normal and a reference along the normal", () => {
    assert.equal(solidTraceLawOf({ kind: "angle", centre: [0, 0, 0], normal: [0, 0, 0], reference: [1, 0, 0] }), null);
    assert.equal(solidTraceLawOf({ kind: "angle", centre: [0, 0, 0], normal: [0, 0, 1], reference: [0, 0, 3] }), null);
  });
});
