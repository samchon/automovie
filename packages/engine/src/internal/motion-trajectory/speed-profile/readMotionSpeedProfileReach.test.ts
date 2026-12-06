import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readMotionSpeedProfileReach } from "./readMotionSpeedProfileReach";

describe("readMotionSpeedProfileReach", (): void => {
  test("bounds the end speed by v^2 = v0^2 +- 2 a s", (): void => {
    // 3^2 + 2*2*4 = 25 and 3^2 - 2*0.625*4 = 4.
    assert.deepEqual(readMotionSpeedProfileReach(3, 4, 2, 0.625), { minimum: 2, maximum: 5 });
  });

  test("lets a stretch long enough to stop reach zero", (): void => {
    assert.deepEqual(readMotionSpeedProfileReach(4, 100, 0, 2), { minimum: 0, maximum: 4 });
  });
});
