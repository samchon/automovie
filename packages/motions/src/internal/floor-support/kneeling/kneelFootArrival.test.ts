import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IKneelFootKey } from "./IKneelFootKey";
import { kneelFootArrival } from "./kneelFootArrival";
import { kneelFootDeparture } from "./kneelFootDeparture";

const key = (x: number, pitch: number): IKneelFootKey => ({
  at: { x, y: 0, z: 0 },
  heading: 0,
  pitch,
  toes: 0,
  planted: true,
});

describe("kneelFootArrival", () => {
  test("lands a moving foot heel up at the toe-strike share of its phase", () => {
    // The toe strikes at 0.8 of the phase, then the foot settles on its toes.
    assert.equal(kneelFootArrival(key(0, 0), key(0.3, -20)), 0.8);
  });

  test("ends at the phase's end for a flat landing or a foot that stays", () => {
    assert.equal(kneelFootArrival(key(0, 0), key(0.3, 0)), 1);
    assert.equal(kneelFootArrival(key(0, 0), key(0.3, 15)), 1);
    // Within 0.1 mm the foot stays, whatever its pitch.
    assert.equal(kneelFootArrival(key(0, 0), key(0.00005, -20)), 1);
  });

  test("never ends before the matching departure starts", () => {
    const from: IKneelFootKey = key(0, -20);
    const to: IKneelFootKey = key(0.3, -20);
    assert.ok(kneelFootDeparture(from, to) <= kneelFootArrival(from, to));
  });
});
