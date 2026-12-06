import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanGuardBounceTimes } from "./readHumanGuardBounceTimes";

test("places a bounce every quarter stance cycle strictly inside the span", () => {
  // At two stance cycles per second a quarter cycle is 1/8 s.
  assert.deepEqual(readHumanGuardBounceTimes(0, 0.5, true), [0.125, 0.25, 0.375]);
  assert.deepEqual(readHumanGuardBounceTimes(1, 1.125, true), []);
});

test("places none without a bounce", () => {
  assert.deepEqual(readHumanGuardBounceTimes(0, 2, false), []);
});
