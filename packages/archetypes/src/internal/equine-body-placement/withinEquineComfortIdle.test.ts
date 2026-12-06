import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { withinEquineComfortIdle } from "./withinEquineComfortIdle";

describe("withinEquineComfortIdle", (): void => {
  test("places a draw linearly between the bounds", (): void => {
    assert.equal(withinEquineComfortIdle([2, 6], 0), 2);
    assert.equal(withinEquineComfortIdle([2, 6], 0.25), 3);
    assert.equal(withinEquineComfortIdle([2, 6], 1), 6);
  });

  test("keeps a degenerate bound", (): void => {
    assert.equal(withinEquineComfortIdle([1.5, 1.5], 0.7), 1.5);
  });
});
