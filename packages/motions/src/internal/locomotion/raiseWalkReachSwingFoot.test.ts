import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { IWalkReachSwingFoot } from "./IWalkReachSwingFoot";
import { raiseWalkReachSwingFoot } from "./raiseWalkReachSwingFoot";

/** A foot whose lowest point lies `low` metres up, its ankle 0.08 m above. */
function foot(low: number): IWalkReachSwingFoot {
  return {
    ankle: { x: 0.1, y: low + 0.08, z: -0.2 },
    rotation: { x: 0, y: 0.6, z: 0, w: 0.8 },
    low,
  };
}

describe("raiseWalkReachSwingFoot", () => {
  test("keeps a foot that already clears its target, or sinks within the settled micrometre", () => {
    for (const low of [0.02, 0.015, 0.015 - 5e-7]) {
      const read: IWalkReachSwingFoot = foot(low);
      assert.equal(raiseWalkReachSwingFoot(read, 0.015), read);
    }
  });

  test("raises a sinking foot by exactly what it sinks, its rotation and plan unchanged", () => {
    const read: IWalkReachSwingFoot = foot(0.005);
    const raised: IWalkReachSwingFoot = raiseWalkReachSwingFoot(read, 0.015);
    assert.equal(raised.low, 0.015);
    assert.equal(raised.ankle.y, read.ankle.y + 0.01);
    assert.equal(raised.ankle.x, read.ankle.x);
    assert.equal(raised.ankle.z, read.ankle.z);
    assert.equal(raised.rotation, read.rotation);
  });
});
