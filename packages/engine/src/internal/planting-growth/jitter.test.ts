import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import { jitter } from "./jitter";

test("is exactly one without an amount", () => {
  assert.equal(jitter(7, 11, 13, 0), 1);
  assert.equal(jitter(7, 11, 13, 0, 4), 1);
});

test("spreads the seeded sample symmetrically by the amount", () => {
  // 1 + a (2 s - 1) for the sample s drawn from (seed, key, salt, index).
  const sample: number = seededValue(7, 11, 13, 4);
  assert.equal(jitter(7, 11, 13, 0.5, 4), 1 + 0.5 * (2 * sample - 1));
});

test("draws index zero by default", () => {
  assert.equal(jitter(7, 11, 13, 0.5), jitter(7, 11, 13, 0.5, 0));
});

test("stays in [1 - amount, 1 + amount) across indices", () => {
  for (let index: number = 0; index < 64; ++index) {
    const value: number = jitter(3, 5, 9, 0.25, index);
    assert.ok(value >= 0.75 && value < 1.25, `${value} at ${index}`);
  }
});
