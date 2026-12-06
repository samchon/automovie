import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePitchEquineEdge } from "./preparePitchEquineEdge";

describe("preparePitchEquineEdge", (): void => {
  // A level run onto a 10 degree climb at 5 m, the hooves 1 m ahead and 1.5 m behind the root.
  const correct = preparePitchEquineEdge([{ at: 5, before: 0, after: -10, ahead: 1, behind: 1.5 }]);

  test("corrects nothing outside the hooves' straddle", (): void => {
    assert.equal(correct(3.9), 0);
    assert.equal(correct(6.6), 0);
  });

  test("blends the body's pitch linearly across the straddle against the trajectory's step", (): void => {
    // Half way across the 2.5 m straddle the body pitches -5 degrees.
    assert.ok(nclose(correct(5.25), -5 - -10, 1e-12));
    assert.ok(nclose(correct(4.5), -2, 1e-12));
    // At the edge the trajectory steps to the new pitch while the body has blended 40%.
    assert.ok(nclose(correct(5), -4 - -10, 1e-12));
  });

  test("sums the corrections of overlapping edges", (): void => {
    const both = preparePitchEquineEdge([
      { at: 5, before: 0, after: -10, ahead: 1, behind: 1.5 },
      { at: 6, before: -10, after: 0, ahead: 1, behind: 1.5 },
    ]);
    assert.ok(nclose(both(5.5), correct(5.5) + preparePitchEquineEdge([{ at: 6, before: -10, after: 0, ahead: 1, behind: 1.5 }])(5.5), 1e-12));
  });
});
