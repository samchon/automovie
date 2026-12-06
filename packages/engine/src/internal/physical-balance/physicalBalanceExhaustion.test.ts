import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { physicalBalanceExhaustion } from "./physicalBalanceExhaustion";

describe("physicalBalanceExhaustion", () => {
  test("starts the clock at the first unrecoverable tick", () => {
    assert.deepEqual(
      physicalBalanceExhaustion({ unrecoverable: true, time: 2, duration: 0.5 }),
      { lostSince: 2, exhausted: false },
    );
  });

  test("keeps the start while support stays unrecoverable and exhausts at the duration, inclusive", () => {
    assert.deepEqual(
      physicalBalanceExhaustion({ unrecoverable: true, lostSince: 2, time: 2.25, duration: 0.5 }),
      { lostSince: 2, exhausted: false },
    );
    assert.deepEqual(
      physicalBalanceExhaustion({ unrecoverable: true, lostSince: 2, time: 2.5, duration: 0.5 }),
      { lostSince: 2, exhausted: true },
    );
  });

  test("clears the clock once support is recoverable", () => {
    assert.deepEqual(
      physicalBalanceExhaustion({ unrecoverable: false, lostSince: 2, time: 9, duration: 0.5 }),
      { lostSince: undefined, exhausted: false },
    );
  });

  test("exhausts at once after a failed landing", () => {
    assert.deepEqual(
      physicalBalanceExhaustion({ unrecoverable: false, failedLanding: true, time: 0, duration: 5 }),
      { lostSince: undefined, exhausted: true },
    );
  });
});
