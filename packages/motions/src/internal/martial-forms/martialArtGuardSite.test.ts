import { martialArtGuardSite } from "./martialArtGuardSite";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

const MEASURE = { shoulderHalfWidth: 0.2, upperArm: 0.3, forearm: 0.25, chestDepth: 0.24, forearmRadius: 0.04 };

test("scales the held site by the shoulder width, the upper arm and the arm's length, inward of each side", () => {
  const held = { inward: 0.5, up: 1, forward: 0.6 };
  // Forward 0.6 of 0.55 m clears the chest's front 0.12 + 0.08 m.
  assert.deepEqual(martialArtGuardSite(held, "left", MEASURE), { x: -0.1, y: 0.3, z: 0.6 * 0.55 });
  assert.deepEqual(martialArtGuardSite(held, "right", MEASURE), { x: 0.1, y: 0.3, z: 0.6 * 0.55 });
});

test("keeps the fist at least a forearm's thickness before the chest", () => {
  const z: number = martialArtGuardSite({ inward: 0, up: 0, forward: 0.1 }, "left", MEASURE).z;
  assert.ok(Math.abs(z - (0.12 + 0.08)) < 1e-12);
});
