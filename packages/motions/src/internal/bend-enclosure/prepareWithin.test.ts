import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareWithin } from "./prepareWithin";

test("finds the angle itself inside the interval, both ends included", (): void => {
  const within = prepareWithin(90);
  assert.equal(within(0, 180), true);
  assert.equal(within(90, 90), true);
  assert.equal(within(-30, 90), true);
  assert.equal(within(91, 179), false);
});

test("finds a full-turn shift of the angle in either direction", (): void => {
  assert.equal(prepareWithin(90)(400, 460), true);
  assert.equal(prepareWithin(90)(-300, -260), true);
  assert.equal(prepareWithin(-270)(0, 180), true);
  assert.equal(prepareWithin(90)(100, 440), false);
  assert.equal(prepareWithin(90)(100, 450), true);
});
