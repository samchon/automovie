import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { roundToThousandths } from "./roundToThousandths";

describe("roundToThousandths", () => {
  test("rounds to three decimals", () => {
    assert.equal(roundToThousandths(1.23456), 1.235);
    assert.equal(roundToThousandths(-0.0004), -0);
  });

  test("keeps a value too large to have thousandths", () => {
    assert.equal(roundToThousandths(1e306), 1e306);
    assert.equal(roundToThousandths(-Number.MAX_VALUE), -Number.MAX_VALUE);
  });
});
