import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareInterpolateCoupling } from "./prepareInterpolateCoupling";

describe("prepareInterpolateCoupling", (): void => {
  const f = prepareInterpolateCoupling([0, 10, 30], [0, 20, 10]);

  test("passes through each knot", (): void => {
    assert.equal(f(0), 0);
    assert.equal(f(10), 20);
    assert.equal(f(30), 10);
  });

  test("interpolates linearly inside each interval", (): void => {
    assert.equal(f(5), 10);
    assert.equal(f(20), 15);
    assert.equal(f(25), 12.5);
  });

  test("holds the end ordinates outside the abscissae", (): void => {
    assert.equal(f(-100), 0);
    assert.equal(f(1e9), 10);
  });
});
