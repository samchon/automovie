import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareAxis } from "./prepareAxis";

describe("prepareAxis", () => {
  test("reads 1 + 2u + 3u^2 + 4u^3 and its first two derivatives at u = 2", () => {
    const axis = prepareAxis([1, 2, 3, 4]);
    assert.equal(axis.value(2), 49);
    assert.equal(axis.first(2), 62);
    assert.equal(axis.second(2), 54);
  });

  test("reads the coefficients themselves at u = 0", () => {
    const axis = prepareAxis([5, -1, 0.5, 7]);
    assert.equal(axis.value(0), 5);
    assert.equal(axis.first(0), -1);
    assert.equal(axis.second(0), 1);
  });
});
