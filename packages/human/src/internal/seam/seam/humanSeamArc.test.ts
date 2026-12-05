import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSeamArc } from "./humanSeamArc";

describe("humanSeamArc", () => {
  test("turns a circle's derivatives into its unit tangent and curvature vector of length 1 / r", () => {
    // A circle of radius 4 at phase 0: d1 = (0, 4), d2 = (-4, 0).
    const [T, k] = humanSeamArc([0, 4], [-4, 0]);
    assert.deepEqual(T, [0, 1]);
    assert.deepEqual(k, [-0.25, 0]);
  });

  test("drops the second derivative's component along the tangent, which only changes speed", () => {
    const [, k] = humanSeamArc([0, 4], [-4, 7]);
    assert.ok(Math.abs(k[0]! + 0.25) < 1e-15);
    assert.ok(Math.abs(k[1]!) < 1e-15);
  });
});
