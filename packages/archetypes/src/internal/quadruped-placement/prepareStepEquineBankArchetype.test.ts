import { AutoMovieArchetypeEquineBank } from "../../animals/AutoMovieArchetypeEquineBank";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IQuadrupedRidePoseGoal } from "./IQuadrupedRidePoseGoal";
import { prepareStepEquineBankArchetype } from "./prepareStepEquineBankArchetype";

// One slide from 0 s to 10 s, sitting down over 2 s and rising over 2 s.
const WINDOW: AutoMovieArchetypeEquineBank.IWindow = { from: 0, to: 10, entry: 2, exit: 2, sit: 20 };
const GOAL: IQuadrupedRidePoseGoal = { x: 0.2, z: 0.5, lift: 0.1, fold: 30, load: 0.5 };

describe("prepareStepEquineBankArchetype", (): void => {
  const step = prepareStepEquineBankArchetype([WINDOW]);

  test("keeps the gait's own goal outside a slide", (): void => {
    assert.equal(step(-1, GOAL), GOAL);
    assert.equal(step(0, GOAL), GOAL);
    assert.equal(step(10, GOAL), GOAL);
    assert.equal(step(12, GOAL), GOAL);
  });

  test("swings and folds the step by STEP once sat back", (): void => {
    const sat = step(5, GOAL);
    const factor = 1 + AutoMovieArchetypeEquineBank.STEP;
    assert.ok(Math.abs(sat.lift - 0.1 * factor) < 1e-12);
    assert.ok(Math.abs(sat.fold - 30 * factor) < 1e-12);
    assert.equal(sat.x, 0.2);
    assert.equal(sat.z, 0.5);
    assert.equal(sat.load, 0.5);
  });

  test("grows the step with the minimum-jerk share while sitting down", (): void => {
    // Halfway through the 2 s entry the minimum-jerk share is one half.
    const half = step(1, GOAL);
    const factor = 1 + AutoMovieArchetypeEquineBank.STEP * 0.5;
    assert.ok(Math.abs(half.lift - 0.1 * factor) < 1e-12);
    assert.ok(Math.abs(half.fold - 30 * factor) < 1e-12);
    const rising = step(9, GOAL);
    assert.ok(Math.abs(rising.lift - 0.1 * factor) < 1e-12);
  });
});
