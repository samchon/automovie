import { exerciseKeyStood } from "./exerciseKeyStood";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

test("closes the leg chain so the thigh meets the pitched pelvis on a level foot", () => {
  // A flat foot keeps the sole level: the ankle takes the shank's lean, and
  // the pelvis pitch equals hip - knee + ankle around the chain.
  for (const [pitch, knee, shank] of [
    [0, 0, 0],
    [30, 90, 20],
    [-10, 45, 15],
    [45, 120, 35],
  ] as const) {
    const limb = exerciseKeyStood(pitch, knee, shank);
    assert.equal(limb.knee, knee);
    assert.equal(limb.ankle, shank);
    assert.equal(limb.hip! - limb.knee! + limb.ankle!, pitch, `${pitch},${knee},${shank}`);
  }
  assert.deepEqual(exerciseKeyStood(30, 90, 20), { hip: 100, knee: 90, ankle: 20 });
});
