import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareJumpPathLerp } from "./prepareJumpPathLerp";

test("interpolates the foot path straight between its ends", () => {
  const lerp = prepareJumpPathLerp({ x: -2, y: 4, z: 8 });
  assert.deepEqual(lerp({ x: 2, y: 8, z: -8 }, 0.25), {
    x: -1,
    y: 5,
    z: 4,
  });
});
