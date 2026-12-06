import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareLowestSinusoid } from "./prepareLowestSinusoid";

describe("prepareLowestSinusoid", () => {
  const lowest = prepareLowestSinusoid({ a: 0, b: 1, c: 0 });

  test("takes an endpoint when the trough is outside the interval", () => {
    assert.ok(Math.abs(lowest(-30, 30) - Math.sqrt(3) / 2) <= 1e-12);
  });

  test("takes the trough when the interval includes it on any turn", () => {
    assert.equal(lowest(90, 270), -1);
    assert.equal(lowest(0, 400), -1);
  });
});
