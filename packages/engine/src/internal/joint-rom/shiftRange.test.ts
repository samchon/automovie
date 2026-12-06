import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { shiftRange } from "./shiftRange";

describe("shiftRange", () => {
  test("keeps an unframed range by reference and passes null through", () => {
    const range = { min: -10, max: 30 };
    assert.equal(shiftRange(range, undefined), range);
    assert.equal(shiftRange(null, { sign: 1, neutral: 5 }), null);
  });

  test("lifts both endpoints into the rig and orders a mirrored pair", () => {
    // rig = (clinical - neutral) / sign.
    assert.deepEqual(shiftRange({ min: -10, max: 30 }, { sign: 1, neutral: 5 }), { min: -15, max: 25 });
    assert.deepEqual(shiftRange({ min: -10, max: 30 }, { sign: -1, neutral: 5 }), { min: -25, max: 15 });
  });
});
