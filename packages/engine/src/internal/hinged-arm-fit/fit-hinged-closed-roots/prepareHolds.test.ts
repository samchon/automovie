import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHolds } from "./prepareHolds";

describe("prepareHolds", () => {
  const holds = prepareHolds({ flexion: { min: 0, max: 150 }, abduction: null, twist: { min: -45, max: 45 } });

  test("holds a reading every axis shows unchanged", () => {
    assert.equal(holds({ flexion: 90, abduction: 0, twist: 10 }), true);
  });

  test("rejects a reading any one axis would change", () => {
    assert.equal(holds({ flexion: 160, abduction: 0, twist: 10 }), false);
    assert.equal(holds({ flexion: 90, abduction: 5, twist: 10 }), false);
    assert.equal(holds({ flexion: 90, abduction: 0, twist: 50 }), false);
  });
});
