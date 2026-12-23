import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { sceneFogTransmittance } from "./sceneFogTransmittance";

describe("sceneFogTransmittance", (): void => {
  test("returns 1 without fog and evaluates exp(-(density * depth)^2) with fog", (): void => {
    const color = { r: 0.8, g: 0.8, b: 0.9, a: null, hex: null };
    assert.equal(sceneFogTransmittance(null, 50), 1);
    assert.equal(sceneFogTransmittance(undefined, 50), 1);
    assert.ok(
      Math.abs(sceneFogTransmittance({ color, density: 0.05 }, 20) - Math.exp(-1)) <= 1e-15,
    );
  });

  test("a medium multiplies over its length and follows the visibility along the ray", (): void => {
    const color = { r: 0.8, g: 0.8, b: 0.9, a: null, hex: null };
    const share = (length: number, depth: number = length): number =>
      sceneFogTransmittance({ color, density: 5, medium: { absorption: 0.01, scattering: 0.02912 } }, depth, length);
    // 3.912 / 0.03912 = 100 m of visibility leaves 2 % of the contrast.
    assert.ok(Math.abs(share(100) - 0.02) < 1e-5);
    assert.ok(Math.abs(share(70) - share(30) * share(40)) < 1e-15);
    assert.equal(share(30, 10), share(30, 25));
  });
});
