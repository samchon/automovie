import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { fanContactPatchRadius } from "./fanContactPatchRadius";

describe("fanContactPatchRadius", () => {
  // The integral of the distance from the apex over the right triangle with
  // legs p along x and s at x = p.
  const quadrature = (p: number, s: number): number => {
    const count = 1000;
    let sum = 0;
    for (let i = 0; i < count; i++) {
      const x = (p * (i + 0.5)) / count;
      const height = (x * s) / p;
      for (let j = 0; j < count; j++) {
        const y = (height * (j + 0.5)) / count;
        sum += Math.hypot(x, y) * (height / count);
      }
    }
    return (sum * p) / count;
  };

  test("integrates the radius over a fan triangle", () => {
    assert.ok(Math.abs(fanContactPatchRadius(1, 1) - (Math.SQRT2 + Math.asinh(1)) / 6) < 1e-15);
    assert.ok(Math.abs(fanContactPatchRadius(0.3, 0.7) - quadrature(0.3, 0.7)) < 1e-6);
  });

  test("gives an empty triangle no radius", () => {
    assert.equal(fanContactPatchRadius(1, 0), 0);
  });
});
