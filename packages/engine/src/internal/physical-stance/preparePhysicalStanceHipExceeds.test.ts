import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalStanceHipExceeds } from "./preparePhysicalStanceHipExceeds";

describe("preparePhysicalStanceHipExceeds", () => {
  // A strip whose support reaches 0.40 forward; the hip reach is 2.04 cm
  // (Koolen et al., Corollary 3).
  const support = [
    { x: -0.5, y: 0, z: -0.12 },
    { x: 0.5, y: 0, z: -0.12 },
    { x: 0.5, y: 0, z: 0.4 },
    { x: -0.5, y: 0, z: 0.4 },
  ];
  const still = { x: 0, y: 0, z: 0 };
  const exceeds = (z: number, reach: number, spin = still, margin = 0, previous?: number): boolean =>
    preparePhysicalStanceHipExceeds(margin)({
      support,
      capture: { x: 0, y: 0, z },
      spin,
      reach: () => reach,
      ...(previous !== undefined ? { previous } : {}),
    });

  test("holds inside the support, the margin or the hip reach", () => {
    assert.equal(exceeds(0.3, 0), false);
    assert.equal(exceeds(0.405, 0, still, 0.01), false);
    assert.equal(exceeds(0.415, 0.0204), false);
  });

  test("steps past the reach unless the spin-free capture point comes back", () => {
    assert.equal(exceeds(0.425, 0.0204), true);
    assert.equal(exceeds(0.415, 0), true);
    assert.equal(exceeds(0.425, 0.0204, { x: 0, y: 0, z: 0.03 }), false);
  });

  test("reads a measured excess over the spin", () => {
    const stall = { x: 0, y: 0, z: 0.085 };
    assert.equal(exceeds(0.465, 0, stall, 0, 0.06), true);
    assert.equal(exceeds(0.465, 0, still, 0, 0.07), false);
  });
});
