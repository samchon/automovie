import { describe, test } from "vitest";
import assert from "node:assert/strict";

import { near } from "../test/trial/near";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { missingTime } from "./missingTime";

const { time } = TRIAL_SETTING.tolerance;

describe("The time that a movement lacks to keep a limit", (): void => {
  test("a rate falls with a power of the time, so its root tells how much longer it takes", (): void => {
    // Twice the time halves a speed, quarters an acceleration and leaves an eighth of the third.
    near(missingTime(20, 10, 1, 3), 3, time, "a speed");
    near(missingTime(40, 10, 2, 3), 3, time, "an acceleration");
    near(missingTime(80, 10, 3, 3), 3, time, "a lean that balances the turning");
  });

  test("one at its limit or below lacks nothing", (): void => {
    for (const power of [1, 2, 3] as const) for (const rate of [0, 5, 10]) assert.equal(missingTime(rate, 10, power, 3), 0);
  });

  test("the same excess lacks more time in a longer movement", (): void => {
    // A thousandth over the limit is a thousandth of the time.
    near(missingTime(10.01, 10, 1, 0.5), 0.0005, time / 100, "in half a second");
    near(missingTime(10.01, 10, 1, 60), 0.06, time / 100, "in a minute");
  });
});
