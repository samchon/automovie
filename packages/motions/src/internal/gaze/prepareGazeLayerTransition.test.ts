import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareGazeLayerTransition } from "./prepareGazeLayerTransition";

test("rises from 0 to 1 over the duration from the start on a minimum-jerk share", () => {
  const transition = prepareGazeLayerTransition(1, undefined);
  assert.equal(transition(1, 0.5).onset, 0);
  // The minimum-jerk share is 10s^3 - 15s^4 + 6s^5: one half at the midpoint.
  assert.ok(nclose(transition(1.25, 0.5).onset, 0.5, 1e-12));
  assert.equal(transition(1.5, 0.5).onset, 1);
  assert.equal(transition(1.5, 0.5).release, 0);
});

test("releases the same way from the end", () => {
  const transition = prepareGazeLayerTransition(0, 2);
  assert.equal(transition(2, 0.4).release, 0);
  assert.ok(nclose(transition(2.2, 0.4).release, 0.5, 1e-12));
  assert.equal(transition(2.4, 0.4).release, 1);
});
