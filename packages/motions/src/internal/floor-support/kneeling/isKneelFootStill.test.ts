import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IKneelFootKey } from "./IKneelFootKey";
import { isKneelFootStill } from "./isKneelFootStill";

describe("isKneelFootStill", () => {
  const key = (x: number, y: number, z: number): IKneelFootKey => ({
    at: { x, y, z },
    heading: 0,
    pitch: 0,
    toes: 0,
    planted: true,
  });

  test("keeps a toe joint that moves no more than a tenth of a millimetre", () => {
    assert.equal(isKneelFootStill(key(1, 0, 2), key(1, 0, 2)), true);
    // 6e-5 and 8e-5 make a 1e-4 hypotenuse: the bound itself stays.
    assert.equal(isKneelFootStill(key(0, 0, 0), key(6e-5, 0, 8e-5)), true);
  });

  test("releases a toe joint that moves farther along any axis", () => {
    assert.equal(isKneelFootStill(key(0, 0, 0), key(2e-4, 0, 0)), false);
    assert.equal(isKneelFootStill(key(0, 0, 0), key(0, 2e-4, 0)), false);
    assert.equal(isKneelFootStill(key(0, 0, 0), key(0, 0, -2e-4)), false);
  });

  test("reads the place alone, not the foot's attitude or planting", () => {
    const turned: IKneelFootKey = {
      ...key(0, 0, 0),
      heading: 90,
      pitch: -50,
      toes: 30,
      planted: false,
    };
    assert.equal(isKneelFootStill(key(0, 0, 0), turned), true);
  });
});
