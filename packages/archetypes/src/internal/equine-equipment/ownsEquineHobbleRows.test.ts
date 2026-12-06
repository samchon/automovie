import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ownsEquineHobbleRows } from "./ownsEquineHobbleRows";

describe("ownsEquineHobbleRows", (): void => {
  const phases = { from: 1, entry: 0.5, hold: 1, exit: 0.5 };

  test("owns the hobbled hops", (): void => {
    assert.equal(ownsEquineHobbleRows({ kind: "hops", count: 3, length: 0.3, strap: 0.4, ...phases }), true);
  });

  test("leaves every other row to its own planner", (): void => {
    assert.equal(ownsEquineHobbleRows({ kind: "kneel", ...phases }), false);
    assert.equal(ownsEquineHobbleRows({ kind: "stamp", limb: "leftFore", ...phases }), false);
  });
});
