import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareAuthoredHumanPhaseSequenceResult } from "../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { heldToolContext } from "../test/motions/heldToolContext";
import { BAR_HANG } from "./BAR_HANG";

test("the bar hang binds only a native hang operand as its base", async (): Promise<void> => {
  const fixture: heldToolContext.IFixture = await heldToolContext();
  const context: IAutoMovieMotionHumanActionContext = fixture.context({});
  const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<string>> =
    prepareAuthoredHumanPhaseSequenceResult<string>(context, {
      phases: [{ name: "hung", length: 0.5 }] satisfies IAutoMovieMotionHumanPhases.IPhase<string>[],
    });
  assert.ok(clock.success);

  const refused: ReturnType<typeof BAR_HANG> = BAR_HANG(context, {
    clocks: [clock.value],
    operands: [{
      type: "custodyCarry",
      get props(): never { throw new Error("A mismatched hang must not read its arguments."); },
    }],
  });
  assert.ok(!refused.success);
  assert.deepEqual(refused.errors.map(({ axis }: IAutoMovieMotionError): string => axis), ["operands[0]"]);
});
