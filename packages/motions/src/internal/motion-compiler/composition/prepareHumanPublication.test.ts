import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartMoveHeld,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { motionCompilerEntry } from "../../test/motions/motionCompilerEntry";
import { compileHumanComposition } from "./compileHumanComposition";

type Instant = "start" | "hold" | "end";
type Clock = IAutoMovieMotionHumanPhases<Instant>;
type Outcome = IAutoMovieMotionHumanAuthoring.IPartOutcome;
type Operand = IAutoMovieMotionHumanOperand<Instant>;

function finding(axis: string, severity: "error" | "warning" = "warning"): IAutoMovieMotionError {
  return toHumanMotionError({
    kind: "parameter", axis, value: -1, reason: "Motion outside the admitted window.", fix: "Increase the window.",
  }, 0, undefined, severity);
}

function clockFor(context: IAutoMovieMotionHumanActionContext): Clock {
  const timing: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<"hold">> =
    prepareAuthoredHumanPhaseSequenceResult<"hold">(context, {
      phases: [{ name: "hold", length: 1, event: false, fixed: true }],
    });
  assert.ok(timing.success);
  return timing.value;
}

test("a transfer binds the seat only after support and keeps it through a refused clasp", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const clock: Clock = clockFor(context);
  const run: ReturnType<typeof compileHumanComposition<"hold">> = compileHumanComposition<"hold">({
    type: "human", timing: { type: "supported", index: 0 }, base: { type: "prepared", index: 0 },
    parts: [{ type: "input", operation: "contact", index: 0 }], policy: {},
  }, { bindSupportedEnds: true });
  const origin: IAutoMovieMotionHumanBase = { kind: "seated", seat: { at: { x: 0, y: 0.4, z: 0 }, yaw: 0 } };
  const destination: IAutoMovieMotionHumanBase = { kind: "seated", seat: { at: { x: 1, y: 0.4, z: 0 }, yaw: 90 } };
  const base: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({ ends: origin });
  const warning: IAutoMovieMotionError = finding("support");
  for (const stop of ["null", "partial", "clasp", "none"] as const) {
    const admitted: boolean = stop === "clasp" || stop === "none";
    const reads: string[] = [];
    const result: ReturnType<typeof run> = run(context, {
      clocks: [clock],
      parts: [admitted
        ? { success: true, value: base, warnings: [warning] }
        : { success: false, errors: [finding("feet", "error")], value: stop === "partial" ? base : null, warnings: [warning] }],
      get ends(): IAutoMovieMotionHumanBase { reads.push("seat"); return destination; },
      get operands(): Operand[] {
        reads.push("clasp");
        return [{ type: "contact", props: {
          part: "rightHand", kind: "grip", start: stop === "clasp" ? "end" : "start",
          end: stop === "clasp" ? "start" : "end",
          support: { kind: "person", subject: "helper", type: "region", region: "palmRight" },
        } }];
      },
    });
    assert.deepEqual(reads, admitted ? ["seat", "clasp"] : []);
    assert.equal(result.success, stop === "none");
    assert.deepEqual(result.warnings, [warning]);
    if (!result.success) assert.equal(result.errors[0]!.axis, admitted ? "operands[0].props.end" : "feet");
    if (stop === "null") assert.equal(result.value, null);
    else {
      assert.equal(result.value?.ends, admitted ? destination : origin);
      assert.equal(result.value?.contacts.length, stop === "none" ? 1 : 0);
    }
    assert.equal(base.ends, origin);
  }
});

test("support, temporary layers and the entry hold gate the implement path in order", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const timing: Clock = clockFor(context);
  const run: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human<"hold">({
    type: "human", timing: { type: "supported", index: 0 }, base: { type: "prepared", index: 0 },
    stages: [{ operation: "add", index: 0, over: [0], extend: [0, 1] }],
    parts: [{ type: "slot", slot: 1 }, { type: "input", operation: "moveHeld", index: 1 }],
    policy: { family: "address" },
  });
  for (const stop of ["support", "trunk", "hold", "path"] as const) {
    const reads: string[] = [];
    const owner: IAutoMovieMotionHumanActionContext = {
      ...context,
      entry: { ...context.entry, holds: stop === "path" ? { right: "bat" } : {} },
    };
    Object.defineProperty(owner, "layerProbe", {
      enumerable: true,
      get(): number { reads.push("layer"); return reads.length; },
    });
    const result: ReturnType<typeof run> = run(owner, {
      clocks: [timing],
      parts: [stop === "support"
        ? { success: false, value: null, errors: [finding("footwork", "error")] }
        : prepareHumanPart({})],
      operands: [{
        type: "add",
        get props(): Extract<Operand, { type: "add" }>["props"] {
          reads.push("trunk");
          return { start: "start", end: "end", rise: stop === "trunk" ? -1 : 0.2, fall: 0.2, angles: {} };
        },
      }, {
        type: "moveHeld",
        get held(): IAutoMovieMotionHumanPartMoveHeld["held"] {
          reads.push("hold");
          return { context: owner, prop: "bat", axis: "implement" };
        },
        get props(): IAutoMovieMotionHumanPartMoveHeld<Instant>["props"] {
          reads.push("path");
          return { frame: { type: "root" }, path: [] };
        },
      }],
    });
    assert.ok(!result.success);
    assert.deepEqual(reads, stop === "support" ? [] : stop === "trunk" ? ["layer", "trunk"]
      : ["layer", "trunk", "layer", "hold", ...(stop === "path" ? ["path"] : [])]);
    if (stop === "hold") assert.equal(result.errors[0]!.axis, "implement");
    if (stop === "support") assert.equal(result.errors[0]!.axis, "footwork");
  }
});

test("warning placement follows each stage once even when a later arm shares the same finding", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const timing: Clock = clockFor(context);
  const a: IAutoMovieMotionError = finding("first");
  const b: IAutoMovieMotionError = finding("second");
  const c: IAutoMovieMotionError = finding("arm");
  const error: IAutoMovieMotionError = finding("refused", "error");
  const empty: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({});
  for (const mode of ["evaluation", "publication"] as const) {
    const run: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human<"hold">({
      type: "human", timing: { type: "prepared", index: 0 }, base: { type: "prepared", index: 0 },
      stages: [{ operation: "add", index: 0 }, { operation: "add", index: 1 }],
      ...(mode === "publication" ? { stageWarnings: mode } : {}),
      parts: [
        { type: "prepared", index: 1 }, { type: "prepared", index: 2 },
        { type: "slot", slot: 2, requires: [3, 4] },
        { type: "slot", slot: 1 }, { type: "slot", slot: 1 },
      ],
      policy: {},
    });
    const add: Operand = { type: "add", props: { start: "start", end: "end", rise: 0.2, fall: 0.2, angles: {} } };
    for (const refused of ["stage", "first", "second", "none"] as const) {
      let calls: number = 0;
      const result: ReturnType<typeof run> = run(context, {
        clocks: [{
          ...timing,
          influence(props: Parameters<Clock["influence"]>[0]): ReturnType<Clock["influence"]> {
            const warnings: IAutoMovieMotionError[] = [++calls === 1 ? a : b];
            if (calls === 2 && refused === "stage") return { success: false, value: null, errors: [error], warnings };
            return { ...timing.influence(props), warnings };
          },
        }],
        operands: [add, add],
        parts: [
          empty,
          refused === "first" ? { success: false, value: null, errors: [error], warnings: [c] }
            : { success: true, value: empty, warnings: [c] },
          refused === "second" ? { success: false, value: null, errors: [error], warnings: [a] }
            : { success: true, value: empty, warnings: [a] },
        ],
      });
      assert.equal(result.success, refused === "none");
      if (!result.success) assert.deepEqual(result.errors, [error]);
      assert.equal(calls, 2);
      assert.deepEqual(result.warnings, refused === "stage" ? [a, b]
        : mode === "evaluation" ? [a, b, c, a] : refused === "none" ? [c, a, b, a] : [c, a, a]);
    }
  }
});

test("independent grips keep each admitted hand and skip the suffix until both succeed", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const timing: Clock = clockFor(context);
  const run: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human<"hold">({
    type: "human", timing: { type: "prepared", index: 0 }, base: { type: "prepared", index: 0 },
    independentPrefix: 2,
    parts: [
      { type: "prepared", index: 1 }, { type: "prepared", index: 2 },
      { type: "input", operation: "contact", index: 0, stopOnRefusal: true },
    ],
    policy: { family: "grips" },
  });
  const admitted: IAutoMovieMotionError = finding("timing");
  for (const mask of [0, 1, 2, 3, 4]) {
    const reads: string[] = [];
    function hand(side: string, bit: number): Outcome {
      reads.push(side);
      return mask & bit ? { success: false, value: null, errors: [finding(side, "error")] }
        : { success: true, value: prepareHumanPart({ events: [{ name: side, time: 0 }] }) };
    }
    const result: ReturnType<typeof run> = run(context, {
      clocks: [timing],
      get parts(): Outcome[] {
        return new Proxy<Outcome[]>([prepareHumanPart({})], {
          get(target: Outcome[], key: string | symbol): unknown {
            return key === "1" ? hand("left", 1) : key === "2" ? hand("right", 2) : Reflect.get(target, key);
          },
        });
      },
      get admittedWarnings(): readonly IAutoMovieMotionError[] { reads.push("admitted"); return [admitted]; },
      get assemblyWarnings(): readonly IAutoMovieMotionError[] { reads.push("assembled"); return []; },
      get operands(): Operand[] {
        reads.push("suffix");
        return [{ type: "contact", props: {
          part: "rightHand", kind: "grip", start: mask === 4 ? "end" : "start", end: "hold",
          support: { kind: "person", subject: "support", type: "region", region: "palmRight" },
        } }];
      },
    });
    assert.equal(result.success, mask === 0);
    assert.ok(result.value !== null);
    assert.deepEqual(reads, ["left", "right", ...(mask === 0 ? ["suffix", "assembled", "admitted"] : mask === 4 ? ["suffix", "admitted"] : [])]);
    assert.deepEqual(result.value.events.map(({ name }) => name), mask === 3 ? [] : mask === 1 ? ["right"] : mask === 2 ? ["left"] : ["left", "right"]);
    assert.equal(result.value.family, mask === 0 ? "grips" : undefined);
    assert.deepEqual(result.warnings ?? [], mask === 0 || mask === 4 ? [admitted] : []);
    if (!result.success)
      assert.deepEqual(result.errors.map(({ axis }) => axis), mask === 1 ? ["left"] : mask === 2 ? ["right"] :
        mask === 3 ? ["left", "right"] : ["operands[0].props.end"]);
  }
});

test("a refused trace never touches digit keys and an empty sequence needs no receiver", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const run: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human<"hold">({
    type: "human", timing: { type: "prepared", index: 0 }, base: { type: "prepared", index: 0 },
    parts: [{ type: "prepared", index: 1 }, {
      type: "input", operation: "handSequence", index: 0, context: 0, over: [1], skipEmpty: true,
    }], policy: {},
  });
  const timing: Clock = clockFor(context);
  const base: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({});
  for (const state of ["refused", "empty", "keyed"] as const) {
    const reads: string[] = [];
    const result: ReturnType<typeof run> = run(context, {
      clocks: [timing],
      parts: [base, state === "refused" ? { success: false, value: null, errors: [finding("trace", "error")] } : base],
      get contexts(): IAutoMovieMotionHumanActionContext[] { reads.push("receiver"); return []; },
      get operands(): Operand[] {
        reads.push("operand");
        return [{ type: "handSequence", props: {
          side: "left",
          get keys(): Extract<Operand, { type: "handSequence" }>["props"]["keys"] {
            reads.push("keys");
            return state === "keyed" ? [{ time: "hold", digits: [] }] : [];
          },
        } }];
      },
    });
    assert.equal(result.success, state === "empty");
    assert.deepEqual(reads, state === "refused" ? [] : state === "empty" ? ["operand", "keys"] : ["operand", "keys", "receiver"]);
    if (!result.success) assert.equal(result.errors[0]!.axis, state === "refused" ? "trace" : "contexts[0]");
  }
});
