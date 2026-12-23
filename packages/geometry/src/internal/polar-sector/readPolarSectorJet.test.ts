import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { readPolarSectorJet } from "./readPolarSectorJet";
import type { IAutoMoviePolarSector } from "../../geometry/curve/IAutoMoviePolarSector";

describe("readPolarSectorJet", () => {
  const a: IAutoMoviePolarSector.IGuide = { angle: 0, value: 2, slope: 0.3, curvature: -1 };
  const b: IAutoMoviePolarSector.IGuide = { angle: 1, value: 1, slope: -0.2, curvature: 0.5 };

  it("meets each guide's value, slope and curvature at its end whatever the fullness", () => {
    for (const full of [0, 0.7, -3]) {
      assert.deepEqual(readPolarSectorJet(a, b, 0.5, full, 0), [2, 0.3, -1]);
      const [value, slope, curvature] = readPolarSectorJet(a, b, 0.5, full, 1);
      assert.ok(Math.abs(value - 1) <= 1e-15);
      assert.ok(Math.abs(slope + 0.2) <= 1e-14);
      assert.ok(Math.abs(curvature - 0.5) <= 1e-12);
    }
  });

  it("adds the fullness at the middle, where the bump 64 xi^3 (1 - xi)^3 is one and flat", () => {
    const bare = readPolarSectorJet(a, b, 0.5, 0, 0.5);
    const full = readPolarSectorJet(a, b, 0.5, 0.25, 0.5);
    assert.equal(full[0] - bare[0], 0.25);
    assert.ok(Math.abs(full[1] - bare[1]) <= 1e-15);
    // B'' = 384 xi (1 - xi)(1 - 5 xi + 5 xi^2) = -24 at the middle, per unit share.
    assert.ok(Math.abs(full[2] - bare[2] - (0.25 * -24) / 0.25) <= 1e-12);
  });

  it("reads a constant radius between equal flat guides", () => {
    const flat: IAutoMoviePolarSector.IGuide = { angle: 0, value: 1, slope: 0, curvature: 0 };
    for (const xi of [0, 0.2, 0.5, 0.9])
      assert.deepEqual(readPolarSectorJet(flat, flat, 1.3, 0, xi).map((v) => v + 0), [1, 0, 0]);
  });
});
