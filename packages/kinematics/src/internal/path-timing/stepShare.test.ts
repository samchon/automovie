import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IEasedStep } from "./IEasedStep";
import { easedStep } from "./easedStep";
import { readEasedStep } from "./readEasedStep";
import { stepShare } from "./stepShare";

/** The step with a count of how often its bends are read, which each value of it needs. */
const counted = (step: IEasedStep): { readonly step: IEasedStep; readonly reads: () => number } => {
  let reads = 0;
  return {
    step: {
      thirds: step.thirds,
      get bends() {
        ++reads;
        return step.bends;
      },
    },
    reads: () => reads,
  };
};

test("the share at which a part is done leads back to that part in every piece of the step, without a search", (): void => {
  for (const peak of [1 / 3, 0.4, 0.5, 0.6, 2 / 3]) {
    const step = easedStep(peak);
    const parts = [1e-9, 1e-3, 0.01, 0.1, 0.25, 0.5, 0.75, 0.9, 0.99, 0.999, 1 - 1e-9, ...step.bends.map((at) => readEasedStep(step, at)[0])];
    for (const part of parts) {
      const { step: watched, reads } = counted(step);
      const share = stepShare(watched, part);
      const [done] = readEasedStep(step, share);
      assert.ok(Math.abs(done - part) <= 1e-14, `peak ${peak}: ${part} is done at ${share}, where ${done} is`);
      // Both bends and the fastest place are read. Halving the time down to 1e-9 reads the step 30 times.
      assert.ok(reads() <= 4, `${reads()} readings`);
      const halving = counted(step);
      const halved = AutoMovieGeometryMath.bracketedBisection((at) => readEasedStep(halving.step, at)[0] >= part, 1, 0, 1e-9);
      assert.ok(Math.abs(halved - share) <= 1e-9 + 1e-14, `${halved} by halving`);
      assert.ok(halving.reads() >= 30);
    }
  }
});

test("what lies beyond the step is reached at its ends", (): void => {
  const step = easedStep(0.4);
  assert.deepEqual([-0.1, 0, 1, 1.1].map((part) => stepShare(step, part)), [0, 0, 1, 1]);
});
