import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanGuardYaw } from "./readHumanGuardYaw";

test("mirrors a right-side yaw for the left side", () => {
  assert.equal(readHumanGuardYaw(30, "right"), 30);
  assert.equal(readHumanGuardYaw(30, "left"), -30);
});

test("adds whole turns before mirroring", () => {
  assert.equal(readHumanGuardYaw(30, "right", 1), 390);
  assert.equal(readHumanGuardYaw(30, "left", -1), 330);
});
