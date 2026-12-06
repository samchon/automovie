import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { PHYSICAL_STANCE_BALANCE_FADE } from "../physical-stance/PHYSICAL_STANCE_BALANCE_FADE";
import { ratePhysicalSwingReference } from "./ratePhysicalSwingReference";

describe("ratePhysicalSwingReference", () => {
  const actual = { x: 1, y: 0, z: 0 };
  const path = { x: 0, y: 0, z: 2 };

  test("starts on the measured rate", () => {
    assert.deepEqual(ratePhysicalSwingReference({ actual, path, time: 0 }), { x: 1, y: 0, z: 0 });
  });

  test("hands over to the path rate across the fade", () => {
    const mid = ratePhysicalSwingReference({ actual, path, time: PHYSICAL_STANCE_BALANCE_FADE / 2 });
    assert.ok(Math.abs(mid.x - 0.5) < 1e-12 && Math.abs(mid.z - 1) < 1e-12);
  });

  test("follows the path rate after the fade and the measured rate before the start", () => {
    assert.deepEqual(ratePhysicalSwingReference({ actual, path, time: PHYSICAL_STANCE_BALANCE_FADE * 3 }), { x: 0, y: 0, z: 2 });
    assert.deepEqual(ratePhysicalSwingReference({ actual, path, time: -1 }), { x: 1, y: 0, z: 0 });
  });
});
