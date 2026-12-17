import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { prepareAuthoredHumanPhaseSequenceResult } from "../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { motionCompilerEntry } from "../test/motions/motionCompilerEntry";
import { prepareCarrierPush } from "./prepareCarrierPush";

test("a refused support skips the push layered over slot zero without reading its arguments or cuts", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<"roll" | "stop">> =
    prepareAuthoredHumanPhaseSequenceResult<"roll" | "stop">(context, {
      phases: [
        { name: "roll", length: 1, fixed: true },
        { name: "stop", length: 0.5, fixed: true },
      ],
    });
  assert.ok(clock.success);
  const support: ReturnType<typeof refuseHumanMotion> = refuseHumanMotion({
    kind: "parameter", axis: "support", value: 0, reason: "The leg is blocked.", fix: "Clear the leg.",
  }, context.offset);
  const result: ReturnType<typeof prepareCarrierPush> = prepareCarrierPush(context, {
    clocks: [clock.value],
    parts: [support],
    operands: [{
      type: "custodyPush",
      get props(): never {
        throw new Error("A skipped push must not sample the carrier frame.");
      },
    }],
    get interrupts(): never {
      throw new Error("A refused support must not read the retained cuts.");
    },
  });
  assert.ok(!result.success);
  assert.equal(result.value, null);
  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0], support.errors[0]);
});
