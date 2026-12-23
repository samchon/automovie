import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { StrikingLimb } from "./StrikingLimb";

describe("executable striking limb", () => {
  /**
   * The bare reaches the striking scenarios place their partners by.
   *
   * Scenarios:
   *
   * 1. A 0.3 m upper arm, a 0.26 m forearm and a 0.19 m hand reach 0.75 m.
   * 2. A 0.45 m thigh, a 0.42 m shank and a 0.26 m foot reach 1.13 m.
   * 3. A knee reaches its 0.45 m thigh and the 0.08 m radius before it.
   */
  test("A bare limb reaches the sum of its own segments", () => {
    assert.ok(nclose(StrikingLimb.arm({ upperArm: 0.3, forearm: 0.26, hand: 0.19 }), 0.75, 1e-12));
    assert.ok(nclose(StrikingLimb.leg({ thigh: 0.45, shank: 0.42, footLength: 0.26 }), 1.13, 1e-12));
    assert.ok(nclose(StrikingLimb.knee({ thigh: 0.45, thighRadius: 0.08 }), 0.53, 1e-12));
  });
});
