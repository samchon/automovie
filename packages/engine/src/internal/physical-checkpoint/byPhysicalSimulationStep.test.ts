import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { byPhysicalSimulationStep } from "./byPhysicalSimulationStep";

describe("byPhysicalSimulationStep", () => {
  const impulse = (step: number, body: string): IAutoMoviePhysicalSimulationInput.IInputImpulse =>
    ({ step, body }) as unknown as IAutoMoviePhysicalSimulationInput.IInputImpulse;

  test("buckets impulses by their step in input order", () => {
    const a = impulse(2, "a");
    const b = impulse(0, "b");
    const c = impulse(2, "c");
    const steps = byPhysicalSimulationStep([a, b, c]);
    assert.equal(steps.length, 3);
    assert.deepEqual(steps[0], [b]);
    assert.equal(steps[1], undefined);
    assert.deepEqual(steps[2], [a, c]);
  });

  test("drops a step that names no stored interval", () => {
    const steps = byPhysicalSimulationStep([impulse(-1, "a"), impulse(1.5, "b"), impulse(Number.MAX_SAFE_INTEGER + 1, "c")]);
    assert.equal(steps.length, 0);
  });
});
