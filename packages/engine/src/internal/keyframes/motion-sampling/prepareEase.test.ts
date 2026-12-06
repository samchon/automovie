import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareEase } from "./prepareEase";

describe("prepareEase", () => {
  test("shapes the ratio by each named curve", () => {
    for (const [curve, ratio, expected] of [
      ["linear", 0.3, 0.3],
      ["easeIn", 0.5, 0.25],
      ["easeOut", 0.5, 0.75],
      ["easeInOut", 0.25, 0.125],
      ["easeInOut", 0.75, 0.875],
      ["easeInOut", 0.5, 0.5],
      ["step", 0.999, 0],
      ["step", 1, 1],
    ] as const)
      assert.equal(prepareEase(curve)(ratio), expected, `${curve} at ${ratio}`);
  });

  test("clamps the ratio to the unit interval", () => {
    for (const curve of ["linear", "easeIn", "easeOut", "easeInOut", "step"] as const) {
      assert.equal(prepareEase(curve)(-1), 0, `${curve} below`);
      assert.equal(prepareEase(curve)(2), 1, `${curve} above`);
    }
  });

  test("reads a cubic Bezier without its points as linear", () => {
    assert.equal(prepareEase("cubicBezier")(0.4), 0.4);
  });
});
