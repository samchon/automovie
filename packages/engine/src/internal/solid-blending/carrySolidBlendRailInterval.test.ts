import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { carrySolidBlendRailInterval } from "./carrySolidBlendRailInterval";

describe("carrySolidBlendRailInterval", () => {
  test("finds the uniform interval holding a clock", () => {
    assert.equal(carrySolidBlendRailInterval(0, 4), 0);
    assert.equal(carrySolidBlendRailInterval(Math.PI / 4, 4), 0);
    assert.equal(carrySolidBlendRailInterval(Math.PI, 4), 2);
  });

  test("wraps clocks outside the first turn", () => {
    assert.equal(carrySolidBlendRailInterval(-Math.PI / 4, 4), 3);
    assert.equal(carrySolidBlendRailInterval(2 * Math.PI + 1, 4), 0);
  });

  test("keeps a clock whose wrapped fraction rounds up to a whole turn in the last interval", () => {
    // -1e-300 turns wraps to 1 - 1e-300, which rounds to 1.
    assert.equal(carrySolidBlendRailInterval(-1e-300, 4), 3);
  });
});
