import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { eventTimeKey } from "./eventTimeKey";

describe("eventTimeKey", (): void => {
  test("writes shot seconds with six decimals", (): void => {
    assert.equal(eventTimeKey(1.25), "1.250000");
    assert.equal(eventTimeKey(0), "0.000000");
  });

  test("collides inside one rounding bin and separates across it", (): void => {
    assert.equal(eventTimeKey(2.0000001), eventTimeKey(2.0000004));
    assert.notEqual(eventTimeKey(2.0000004), eventTimeKey(2.0000016));
  });

  test("keeps exponent and nonfinite spellings", (): void => {
    assert.equal(eventTimeKey(1e21), "1e+21");
    assert.equal(eventTimeKey(Number.NaN), "NaN");
    assert.equal(eventTimeKey(Number.POSITIVE_INFINITY), "Infinity");
  });
});
