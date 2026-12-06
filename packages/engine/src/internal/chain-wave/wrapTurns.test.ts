import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { wrapTurns } from "./wrapTurns";

describe("wrapTurns", () => {
  test("keeps the fraction of a positive count of turns", () => {
    assert.equal(wrapTurns(2.25), 0.25);
    assert.equal(wrapTurns(0), 0);
  });

  test("wraps a negative count onto the next turn below", () => {
    assert.equal(wrapTurns(-0.25), 0.75);
    assert.equal(wrapTurns(-3), 0);
  });
});
