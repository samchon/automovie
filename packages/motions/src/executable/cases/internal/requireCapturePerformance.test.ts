import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieCompiler } from "@automovie/compiler";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { requireCapturePerformance } from "./requireCapturePerformance";

test("reports every refused action before capture can read a partial display", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const location = {
      file: "packages/motions/src/executable/cases/internal/requireCapturePerformance.test.ts",
      line: 16,
      column: 5,
    };
    const first = AutoMovieMotionHumanChain.subject("actor").play({
      id: "pickupA",
      location,
      ...AutoMovieMotionHumanHandling.pickUp({
        prop: "missingPropA",
        handle: "grip",
        hand: "right",
        lift: 0.1,
        reach: 0.4,
        gripClosed: 0.12,
        liftOff: 0.2,
        lifted: 0.3,
      }),
    });
    const second = AutoMovieMotionHumanChain.subject("receiver").play({
      id: "pickupB",
      location,
      ...AutoMovieMotionHumanHandling.pickUp({
        prop: "missingPropB",
        handle: "grip",
        hand: "right",
        lift: 0.1,
        reach: 0.4,
        gripClosed: 0.12,
        liftOff: 0.2,
        lifted: 0.3,
      }),
    });
    assert.throws(() => requireCapturePerformance(compiler, {
      name: "capture-refusal",
      seed: "capture refusal",
      location,
      performers: ["actor", "receiver"].map((subject) => ({
        subject,
        body: "m-average",
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" } as const,
      })),
      composition: [first, second],
    }), (error: unknown): boolean => {
      assert.ok(error instanceof AggregateError);
      assert.ok(error.errors.length >= 2);
      const serialized = JSON.stringify(error.errors);
      assert.match(serialized, /missingPropA/);
      assert.match(serialized, /missingPropB/);
      return true;
    });
  } finally {
    compiler.close();
  }
});
