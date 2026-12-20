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
});
