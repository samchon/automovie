import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanGuardHeading } from "./readHumanGuardHeading";

test("reads the ground heading from +z toward +x in degrees", () => {
  assert.equal(readHumanGuardHeading({ x: 0, y: 5, z: 1 }, 7), 0);
  assert.ok(Math.abs(readHumanGuardHeading({ x: 1, y: 0, z: 0 }, 7) - 90) < 1e-12);
  assert.ok(Math.abs(readHumanGuardHeading({ x: -1, y: 0, z: -1 }, 7) + 135) < 1e-12);
});

test("keeps the fallback for a direction with no ground component", () => {
  assert.equal(readHumanGuardHeading({ x: 0, y: 1, z: 0 }, 7), 7);
});
