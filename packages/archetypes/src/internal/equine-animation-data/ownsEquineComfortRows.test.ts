import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ownsEquineComfortRows } from "./ownsEquineComfortRows";

describe("ownsEquineComfortRows", (): void => {
  const phases = { from: 1, entry: 0.5, hold: 1, exit: 0.5 };

  test("owns the stamp and the paw", (): void => {
    assert.equal(ownsEquineComfortRows({ kind: "stamp", limb: "leftFore", ...phases }), true);
    assert.equal(ownsEquineComfortRows({ kind: "paw", side: "right", strokes: 3, ...phases }), true);
  });

  test("leaves a liberty row to its own planner", (): void => {
    assert.equal(ownsEquineComfortRows({ kind: "kneel", ...phases }), false);
    assert.equal(ownsEquineComfortRows({ kind: "bow", side: "left", ...phases }), false);
  });
});
