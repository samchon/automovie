import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareActionSummary } from "../../action-preparation/prepareActionSummary";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import { prepareHumanBaseOnly } from "../../part-composition/prepareHumanBaseOnly";
import { humanBaseUnder } from "../../partner-contact/humanBaseUnder";
import { motionCompilerEntry } from "../../test/motions/motionCompilerEntry";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { compileHumanComposition } from "./compileHumanComposition";
import { compileClockedPlacement } from "./compileClockedPlacement";
import { compileFittedSteps } from "./compileFittedSteps";
import { compileMotionPhase } from "./compileMotionPhase";
import { compileMotionSequence } from "./compileMotionSequence";

function finding(axis: string, severity: "warning" | "error"): IAutoMovieMotionError {
  return toHumanMotionError({
    kind: "parameter", axis, value: 0, reason: "The interval collapsed.", fix: "Extend the interval.",
  }, 0, undefined, severity);
}

test("a fixed phase publishes only authored cues and admits cuts only on success", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const part: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    events: [{ name: "arrive", time: 0.5 }],
  });
  const apply: ReturnType<typeof compileMotionPhase> = compileMotionPhase("span", prepareActionSummary);
  const accepted: ReturnType<typeof apply> = apply(context, { success: true, value: part }, 1, {
    family: "travel", decisive: "arrive",
  });
  assert.ok(accepted.success);
  assert.equal(accepted.value.decisive, "arrive");
  assert.equal(accepted.value.events.length, 1);
  assert.equal(accepted.value.events[0]!.name, "arrive");
  assert.ok(nclose(accepted.value.events[0]!.time, 0.5, 1e-12));
  for (const phase of ["span", "end"]) {
    const refused: ReturnType<typeof apply> = compileMotionPhase(phase, prepareActionSummary)(context, {
      success: false, value: part, errors: [finding("base", "error")],
    }, 1, {
      family: "travel",
      get interrupts(): never { throw new Error("A refused base cannot be cut."); },
    });
    assert.ok(!refused.success && refused.value !== null);
    assert.equal(refused.value.decisive, undefined);
    assert.deepEqual(refused.errors.map((error: IAutoMovieMotionError): string => error.axis),
      phase === "end" ? ["base", "phases[0].name"] : ["base"]);
  }
});

test("a fixed placement admits timing before settlement and retains the playable refusal", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = { ...await motionCompilerEntry(), settled: true };
  const prior: IAutoMovieMotionError = finding("planned", "warning");
  const later: IAutoMovieMotionError = finding("settled", "warning");
  const refusal: IAutoMovieMotionError = finding("limit", "error");
  let settlements: number = 0;
  const plan: IAutoMovieMotionHumanActionPlan = {
    ...humanBaseUnder(context, 1),
    yields: ["head"],
    prepare: (): ReturnType<NonNullable<IAutoMovieMotionHumanActionPlan["prepare"]>> => {
      ++settlements;
      return { success: false, value: humanBaseUnder(context, 0.5), warnings: [later], errors: [refusal] };
    },
  };
  const invalid: ReturnType<ReturnType<typeof compileClockedPlacement>> =
    compileClockedPlacement("end")(context, plan, {}, { warnings: [prior] });
  assert.ok(!invalid.success && invalid.value === null);
  assert.equal(invalid.errors[0]!.axis, "phases[0].name");
  assert.deepEqual(invalid.warnings, [prior]);
  assert.equal(settlements, 0);
  const placed: ReturnType<ReturnType<typeof compileClockedPlacement>> =
    compileClockedPlacement("span")(context, plan, {
      get yields(): never { throw new Error("The plan already declares its yields."); },
      get interrupts(): never { throw new Error("A refused placement cannot be cut."); },
    }, { warnings: [prior] });
  assert.equal(settlements, 1);
  assert.ok(!placed.success && placed.value !== null);
  assert.deepEqual(placed.errors, [refusal]);
  assert.deepEqual(placed.warnings, [prior, later]);
  assert.deepEqual(placed.value.yields, ["head"]);
  const track: IAutoMovieMotionHumanPreparedPart["tracks"][number] | undefined = placed.value.tracks[0];
  assert.ok(track?.type === "posture");
  assert.ok(nclose(track.end, 0.5, 1e-12));
});

test("a missing upright course refuses before publication reads its cuts", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const climb: ReturnType<typeof compileFittedSteps<"ropeUpright">> = compileFittedSteps("ropeUpright", {});
  const result: ReturnType<typeof climb> = climb(context, {
    kind: "climb", rope: "absent", line: "line", rise: 1,
  }, {
    get yields(): never { throw new Error("An absent course cannot publish yields."); },
  });
  assert.ok(!result.success && result.value === null);
  assert.ok(result.errors.length > 0);
});

test("a supported course obtains its duration from the route and its yields from the binding", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const walk: ReturnType<typeof compileFittedSteps<"walk">> = compileFittedSteps("walk", {});
  const first: ReturnType<typeof walk> = walk(context, { to: { x: 0, y: 0, z: 1 } }, { yields: ["head"] });
  const second: ReturnType<typeof walk> = walk(context, { to: { x: 0, y: 0, z: 5 } }, { yields: [] });
  assert.ok(first.success && second.success);
  assert.ok(first.value.end > 0 && second.value.end > first.value.end);
  assert.deepEqual(first.value.yields, ["head"]);
  assert.deepEqual(second.value.yields, []);
});

test("a live phase sequence admits names before reading operands and publishes an aimed arrival once", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const apply: ReturnType<typeof compileMotionSequence<string>> =
    compileMotionSequence<string>(prepareHumanBaseOnly);
  const prior: IAutoMovieMotionError = finding("source", "warning");
  const later: IAutoMovieMotionError = finding("stance", "warning");
  const invalid: ReturnType<typeof apply> = apply(context, {
    phases: [{ name: "step", length: 1 }, { name: "step", length: 1 }],
  }, (): never => { throw new Error("Repeated names must prevent binding."); }, { warnings: [prior] });
  assert.ok(!invalid.success && invalid.value === null);
  assert.equal(invalid.errors[0]!.axis, "phases[1].name");
  assert.deepEqual(invalid.warnings, [prior]);
  let bindings: number = 0;
  const placed: ReturnType<typeof apply> = apply(context, {
    phases: [
      { name: "approach", length: { type: "aimed", reach: 0.3, target: 0.05 }, event: false },
      { name: "arrive", length: 0.25, fixed: true },
      { name: "release", length: 0, fixed: true },
    ],
  }, (clock: IAutoMovieMotionHumanPhases<string>): IAutoMovieMotionHumanBinding<string> => {
    ++bindings;
    assert.ok(clock.time("arrive") > 0);
    return {
      parts: [{ success: true, value: prepareHumanPart({}), warnings: [later] }],
      decisive: "arrive",
    };
  }, { warnings: [prior] });
  assert.ok(placed.success);
  assert.equal(bindings, 1);
  assert.deepEqual(placed.warnings, [prior, later]);
  assert.equal(placed.value.events.length, 2);
  assert.equal(placed.value.events[0]!.name, "arrive");
  assert.equal(placed.value.events[1]!.name, "release");
  assert.ok(nclose(placed.value.end - placed.value.events[0]!.time, 0.25, 1e-12));
  assert.equal(placed.value.decisive, "arrive");
});

test("a refused action plan publishes its settled prefix without reading the final policy or grip", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = { ...await motionCompilerEntry(), settled: true };
  const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<string>> =
    prepareAuthoredHumanPhaseSequenceResult(context, { phases: [{ name: "stride", length: 1, fixed: true }] });
  assert.ok(clock.success);
  const compose: ReturnType<typeof compileHumanComposition<string>> = compileHumanComposition<string>({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "input", operation: "actionPlan", index: 0 },
    onBaseFailure: { events: "none", policy: "omit" },
    parts: [{ type: "input", operation: "gripOn", index: 1, over: [0] }],
    policy: { yields: ["head"] },
  });
  const route: IAutoMovieMotionError = finding("route", "error");
  const limit: IAutoMovieMotionError = finding("limit", "error");
  const plan: IAutoMovieMotionHumanActionPlan = {
    ...humanBaseUnder(context, 0.75),
    prepare: (): ReturnType<NonNullable<IAutoMovieMotionHumanActionPlan["prepare"]>> =>
      ({ success: false, value: humanBaseUnder(context, 0.5), errors: [limit] }),
  };
  const result: ReturnType<typeof compose> = compose(context, {
    clocks: [clock.value],
    operands: [
      { type: "actionPlan", props: { source: { success: false, value: plan, errors: [route] } } },
      { type: "gripOn", beneath: "only", get props(): never { throw new Error("Unreached grip."); } },
    ],
    get yields(): never { throw new Error("Unreached yields."); },
  });
  assert.ok(!result.success && result.value !== null);
  assert.deepEqual(result.errors.map((item: IAutoMovieMotionError): string => item.axis), ["route", "limit"]);
  assert.ok(nclose(result.value.end, 0.5, 1e-12));
  assert.equal(result.value.yields, undefined);
  assert.equal(result.value.events.length, 0);
});

test("an explicit grip underlay can leave the live reach context unchanged", async (): Promise<void> => {
  const entered: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const stop: Error = new Error("Reached the handle.");
  const context: IAutoMovieMotionHumanActionContext = {
    ...entered,
    beneath: [prepareHumanPart({})],
    prop(this: IAutoMovieMotionHumanActionContext, subject: string): never {
      assert.equal(subject, "rail");
      assert.equal(this, context);
      throw stop;
    },
  };
  const apply: ReturnType<typeof compileHumanComposition<"hold">> = compileHumanComposition<"hold">({
    type: "human",
    timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1, fixed: true }] } },
    base: { type: "prepared", index: 0 },
    parts: [{ type: "input", operation: "gripOn", index: 0, over: [0] }],
    policy: {},
  });
  assert.throws((): ReturnType<typeof apply> => apply(context, {
    parts: [prepareHumanPart({})],
    operands: [{
      type: "gripOn", beneath: "only",
      props: { side: "right", time: "hold", target: { type: "site", entity: "rail", site: "handle" } },
    }],
  }), (error: unknown): boolean => error === stop);
});
