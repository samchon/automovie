import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanAuthoringResult } from "../../part-composition/prepareHumanAuthoringResult";
import { motionCompilerEntry } from "../../test/motions/motionCompilerEntry";
import { compileClockedLocomotion } from "./compileClockedLocomotion";

test("the route and its fixed phase must both succeed before the dependent part", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry(4);
  const route: IAutoMovieMotionHumanStep.IMeasureLocomote = {
    mode: "walk", path: [{ x: 0, y: 0, z: 1.5 }],
  };
  const apply: ReturnType<typeof compileClockedLocomotion<"walk", "finish">> =
    compileClockedLocomotion<"walk", "finish">("walk", { end: "finish" });
  function forbidden(): never {
    throw new Error("A refused schedule must not start the continuation.");
  }
  const absent: ReturnType<typeof apply> = apply(context, { ...route, speed: -1 }, forbidden);
  assert.ok(!absent.success && absent.value === null);
  const invalid: ReturnType<typeof apply> = compileClockedLocomotion<"end">("end", {})(
    context, route, forbidden,
  );
  assert.ok(!invalid.success && invalid.value === null);
  assert.equal(invalid.errors[0]!.axis, "phases[0].name");
  let calls: number = 0;
  const fit: ReturnType<typeof apply> = apply(context, route, (
    base: IAutoMovieMotionHumanPreparedPart,
    phases: IAutoMovieMotionHumanPhases<"walk" | "finish" | "start" | "end">,
  ): ReturnType<typeof prepareHumanAuthoringResult> => {
    ++calls;
    assert.ok(nclose(phases.time("finish"), phases.end, 1e-9));
    return prepareHumanAuthoringResult(context, { phases, base, parts: [] });
  });
  assert.ok(fit.success);
  assert.equal(calls, 1);
  assert.equal(fit.value.events.filter(({ name }) => name === "finish").length, 1);
});
