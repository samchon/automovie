import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readHingedSwivelSecondKey } from "./readHingedSwivelSecondKey";

describe("readHingedSwivelSecondKey", () => {
  test("reads the tiebreak, or 0 without one", () => {
    assert.equal(readHingedSwivelSecondKey({ overshoot: 0, deviation: 1 }), 0);
    assert.equal(
      readHingedSwivelSecondKey({ overshoot: 0, deviation: 1, tiebreak: () => -4 }),
      -4,
    );
  });
});
