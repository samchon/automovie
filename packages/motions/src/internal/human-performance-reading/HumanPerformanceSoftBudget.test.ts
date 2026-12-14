import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSoftBodyDomain } from "@automovie/interface";
import {
  HumanPerformanceSoftBudget,
} from "./HumanPerformanceSoftBudget";
import { softPanel } from "../test/engine/softPanel";

/**
 * `HumanPerformanceSoftBudget` counts the native soft steps a film duration
 * takes, the ceiling of the duration over the domain's step with a rounding
 * guard, and refuses a count past the domain's budget.
 *
 * Scenarios, for a panel of 1/64 s steps and a budget of 1000:
 *
 * 1. One second is 64 steps, 1.01 s is 65 and no time is none.
 * 2. 1.1 s of 0.1 s steps divides to 11.000000000000002 in floating point and
 *    counts 11, not 12: the guard absorbs the rounding.
 * 3. 15.625 s is exactly the budget's 1000 steps and is admitted; one step more
 *    is refused naming the subject's `soft.solver.maxSteps`, the count and the
 *    budget as the range's maximum.
 */
describe("HumanPerformanceSoftBudget", () => {
  test("counts the native soft steps of a duration and refuses a count past the budget", () => {
    const domain: IAutoMovieSoftBodyDomain = softPanel({ columns: 2, rows: 2 });

    // 1. The ceiling.
    // Compared by value: the guard's ceiling of no time is a signed zero.
    const counts: number[] = [1, 1.01, 0].map((duration: number): number => {
      const counted = HumanPerformanceSoftBudget("cloth", domain, duration);
      assert.ok(counted.success);
      return counted.value;
    });
    assert.ok(
      counts.length === 3 && counts[0] === 64 && counts[1] === 65 && counts[2] === 0,
      "steps of a duration",
    );

    // 2. The rounding guard.
    const rounded = HumanPerformanceSoftBudget(
        "cloth",
        { ...domain, solver: { ...domain.solver, fixedStepDuration: 0.1 } },
        1.1,
      );
    assert.ok(rounded.success);
    assert.equal(rounded.value, 11, "a quotient a rounding above a whole number");

    // 3. The budget.
    const limit = HumanPerformanceSoftBudget("cloth", domain, 15.625);
    assert.ok(limit.success);
    assert.equal(limit.value, 1000, "the budget itself is admitted");
    const exceeded = HumanPerformanceSoftBudget("cloth", domain, 15.625 + 1 / 64);
    assert.ok(!exceeded.success);
    const error = exceeded.errors[0];
    assert.ok(error !== undefined);
    assert.equal(error?.kind, "parameter");
    assert.equal(error?.axis, "cloth.soft.solver.maxSteps");
    assert.equal(error?.value, 1001);
    assert.ok(error.feasible?.kind === "range");
    assert.equal(error.feasible.minimum, 0);
    assert.equal(error.feasible.maximum, 1000);
  });
});
