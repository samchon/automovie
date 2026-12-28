import assert from "node:assert/strict";
import { describe, test } from "vitest";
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

  test("evaluates easeInOut second half by exact squaring without powBinary64 (NM68)", () => {
    const ease = prepareEase("easeInOut");
    for (const x of [0.5, 0.6, 0.75, 0.85, 0.99, 1]) {
      const y: number = -2 * x + 2;
      assert.ok(Object.is(ease(x), 1 - (y * y) / 2), `x=${x}`);
    }
  });
});
