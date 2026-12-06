import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readExactHingedSwivelDeviation } from "./readExactHingedSwivelDeviation";

describe("readExactHingedSwivelDeviation", () => {
  test("reads the exact deviation when deferred and the bound otherwise", () => {
    assert.equal(readExactHingedSwivelDeviation({ overshoot: 0, deviation: 2 }), 2);
    assert.equal(
      readExactHingedSwivelDeviation({ overshoot: 0, deviation: 2, exact: () => 3 }),
      3,
    );
  });
});
