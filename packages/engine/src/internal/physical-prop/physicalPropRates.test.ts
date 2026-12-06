import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { AIR_DENSITY } from "../physical-air/AIR_DENSITY";
import { physicalPropRollStop } from "./physicalPropRollStop";
import { preparePhysicalPropFlutterRate } from "./preparePhysicalPropFlutterRate";

describe("physicalPropRollStop", () => {
  it("distinguishes drive along, opposite and across the motion", () => {
    const pull = { x: 1, y: 0, z: 0 };
    assert.equal(physicalPropRollStop({ x: 4, y: 0, z: 0 }, pull, 2), 4);
    assert.equal(physicalPropRollStop({ x: -4, y: 0, z: 0 }, pull, 2), 4 / 3);
    assert.equal(physicalPropRollStop({ x: 0, y: 3, z: 0 }, pull, 2), 2);
    assert.equal(physicalPropRollStop({ x: 4, y: 0, z: 0 }, pull, 1), Infinity);
  });
});

describe("preparePhysicalPropFlutterRate", () => {
  it("keeps a neutrally buoyant stationary plate in equilibrium at any pitch", () => {
    const acceleration = preparePhysicalPropFlutterRate(0.2, 0.01, AIR_DENSITY);
    for (const angle of [-0.9, 0, 0.6]) {
      const rate = acceleration(0, 0, angle, 0);
      assert(rate.x === 0 && rate.y === 0 && rate.pitch === 0);
    }
  });
});
