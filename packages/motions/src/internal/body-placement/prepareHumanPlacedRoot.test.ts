import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareHumanPlacedRoot } from "./prepareHumanPlacedRoot";

const root = prepareHumanPlacedRoot({ x: 0.1, y: 0.4, z: 0.2 });

test("puts the root so its resting offset, turned by the posture's heading, lands on the point", () => {
  assert.ok(vclose(root({ yaw: 0, pitch: 0, roll: 0 }, { x: 1, y: 1, z: 1 }), { x: 0.9, y: 0.6, z: 0.8 }, 1e-15));
  // At yaw 90 the offset's +Z turns to +X and its +X to -Z.
  assert.ok(vclose(root({ yaw: 90, pitch: 0, roll: 0 }, { x: 1, y: 1, z: 1 }), { x: 0.8, y: 0.6, z: 1.1 }, 1e-12));
});
