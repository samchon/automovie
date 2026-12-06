import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IKneelFootKey } from "./IKneelFootKey";
import { kneelFootDeparture } from "./kneelFootDeparture";

const key = (x: number, pitch: number): IKneelFootKey => ({
  at: { x, y: 0, z: 0 },
  heading: 0,
  pitch,
  toes: 0,
  planted: true,
});

describe("kneelFootDeparture", () => {
  test("starts a foot leaving a heel-up stance after the toe-strike share's complement", () => {
    // The 0.8 toe-strike share leaves the first 0.2 of the phase on the toes.
    assert.ok(Math.abs(kneelFootDeparture(key(0, -20), key(0.3, 0)) - 0.2) < 1e-12);
  });

  test("starts at the phase's start from a flat stance or for a foot that stays", () => {
    assert.equal(kneelFootDeparture(key(0, 0), key(0.3, -20)), 0);
    assert.equal(kneelFootDeparture(key(0, 10), key(0.3, 0)), 0);
    assert.equal(kneelFootDeparture(key(0, -20), key(0.00005, 0)), 0);
  });
});
