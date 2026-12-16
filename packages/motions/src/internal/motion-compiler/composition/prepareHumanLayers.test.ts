import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionCompiler } from "../../../index";
import { defineHumanCuts } from "../../action-cuts/defineHumanCuts";
import { readAuthoredHumanMotion } from "../../action-placement/readAuthoredHumanMotion";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import { motionCompilerEntry } from "../../test/motions/motionCompilerEntry";

test("live incoming cuts survive a retained prefix and never run without a base", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human<"hold">({
    type: "human",
    timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1, fixed: true }] } },
    base: { type: "prepared", index: 0 },
    parts: [{ type: "prepared", index: 1 }],
    policy: { accepts: {} },
  });
  const incoming: IAutoMovieMotionHumanPreparedCuts = defineHumanCuts({
    rows: [{ target: "pickUp", window: { start: "lifted", end: 1 }, keep: ["grip"] }],
  });
  const outgoing: IAutoMovieMotionHumanPreparedCuts = defineHumanCuts({
    rows: [{ target: "any", window: "fromRelax" }],
  });
  for (const count of [0, 1, 2]) {
    const log: string[] = [];
    const result: ReturnType<typeof prepare> = prepare(context, {
      parts: Array.from({ length: count }, (): IAutoMovieMotionHumanPreparedPart => prepareHumanPart({})),
      get interrupts(): IAutoMovieMotionHumanPreparedCuts {
        log.push("out");
        return outgoing;
      },
      get accepts(): IAutoMovieMotionHumanPreparedCuts {
        log.push("in");
        return incoming;
      },
    });
    assert.equal(result.success, count === 2);
    assert.deepEqual(log, count === 2 ? ["out", "in"] : count === 1 ? ["in"] : []);
    if (count === 0) assert.equal(result.value, null);
    else {
      assert.equal(result.value?.accepts, incoming);
      if (count === 2) assert.equal(result.value?.interrupts, outgoing);
      else assert.deepEqual(result.value?.interrupts, {});
    }
  }
});

test("a refused layer suppresses dependent contacts and aliases, retaining ordered independent findings", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human<"hold">({
    type: "human",
    timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1 }] } },
    base: { type: "prepared", index: 0 },
    parts: [
      { type: "prepared", index: 1 },
      { type: "input", operation: "handBack", index: 0, context: 1, over: [0, 1] },
      { type: "slot", slot: 2 },
      { type: "input", operation: "gripOn", index: 1, over: [3] },
      { type: "prepared", index: 2 },
      { type: "prepared", index: 3 },
      { type: "input", operation: "gripOn", index: 2, over: [6, 5] },
    ],
    policy: { decisive: "grip" },
  });
  const early: IAutoMovieMotionError = finding("entry", "warning");
  const guard: IAutoMovieMotionError = finding("pose", "error");
  const later: IAutoMovieMotionError = finding("later", "error");
  const late: IAutoMovieMotionError = finding("exit", "warning");
  const prefix: IAutoMovieMotionEvent = { name: "stopped", time: 0.25 };
  const result: ReturnType<typeof prepare> = prepare(context, {
    parts: [
      { success: true, value: prepareHumanPart({}), warnings: [early] },
      { success: false, errors: [guard], value: prepareHumanPart({ events: [prefix] }) },
      {
        success: false,
        errors: [later],
        warnings: [late],
        get value(): never {
          throw new Error("A failed suffix contributes only findings.");
        },
      },
      {
        success: true,
        get value(): never {
          throw new Error("The other prerequisite already prevents this layer.");
        },
      },
    ],
    get operands(): never {
      throw new Error("No contact can consume a refused layer.");
    },
    get contexts(): never {
      throw new Error("No layer can consume a context after refusal.");
    },
    get decisive(): never {
      throw new Error("A retained prefix cannot publish a decisive event.");
    },
  });
  assert.ok(!result.success && result.value !== null);
  assert.deepEqual(result.errors, [guard, later]);
  assert.deepEqual(result.warnings, [early, late]);
  assert.equal(result.value.events[0], prefix);
  assert.equal(result.value.decisive, undefined);
});

test("a layered grip's reader sees the original support, receiver and settlement observer", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  delete context.settled;
  const base: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({});
  const stop: Error = new Error("Stop after observing the reached reader.");
  let reads: number = 0;
  const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<"approach" | "hold">> = AutoMovieMotionCompiler.human<"approach" | "hold">({
    type: "human",
    timing: { type: "sequence", props: { phases: [
      { name: "approach", length: 0.5, fixed: true },
      { name: "hold", length: 0.5, fixed: true },
    ] } },
    base: { type: "prepared", index: 0 },
    parts: [{ type: "input", operation: "gripOn", index: 0, over: [0] }],
    policy: {},
  });
  assert.throws((): ReturnType<typeof readAuthoredHumanMotion> => readAuthoredHumanMotion({
    ...context,
    prop(this: IAutoMovieMotionHumanActionContext, subject: string): never {
      assert.equal(subject, "rail");
      assert.equal(this.beneath?.at(-1), base);
      assert.equal(reads, 0);
      assert.equal(this.settled, undefined);
      throw stop;
    },
  }, (active: IAutoMovieMotionHumanActionContext): ReturnType<typeof prepare> => prepare(active, {
    parts: [base],
    operands: [{
      type: "gripOn",
      props: { side: "right", time: "hold", target: { type: "site", entity: "rail", site: "handle" } },
    }],
  }), (): void => {
    ++reads;
  }), (error: unknown): boolean => error === stop);
  assert.equal(reads, 1);
});

test("an existing context keeps its receiver and a missing one refuses before reading arguments", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry(7);
  const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human<"hold">({
    type: "human",
    timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1 }] } },
    base: { type: "prepared", index: 0 },
    parts: [{ type: "input", operation: "gripOn", index: 0, context: 0 }],
    policy: {},
  });
  const base: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({});
  const missing: ReturnType<typeof prepare> = prepare(context, {
    parts: [base],
    get operands(): never {
      throw new Error("A missing context cannot prepare a grip.");
    },
  });
  assert.ok(!missing.success);
  assert.equal(missing.errors[0]?.axis, "contexts[0]");
  assert.equal(missing.errors[0]?.location?.filmTime, 7);
  const stop: Error = new Error("Stop at the first live read.");
  const selected: IAutoMovieMotionHumanActionContext = {
    ...context,
    prop(this: IAutoMovieMotionHumanActionContext): never {
      assert.equal(this, selected);
      throw stop;
    },
  };
  assert.throws((): ReturnType<typeof prepare> => prepare(context, {
    parts: [base],
    contexts: [selected],
    operands: [{
      type: "gripOn",
      props: { side: "right", time: "hold", target: { type: "site", entity: "rail", site: "handle" } },
    }],
  }), (error: unknown): boolean => error === stop);
});

test("only an admitted action reads its selected event once for publication and diagnostics", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<"turn">> = AutoMovieMotionCompiler.human<"turn">({
    type: "human",
    timing: { type: "sequence", props: { phases: [{ name: "turn", length: 1, fixed: true }] } },
    base: { type: "entered", props: {} },
    parts: [],
    policy: { decisive: "turn" },
  });
  let reads: number = 0;
  const outcome: ReturnType<typeof prepare> = prepare(context, {
    get decisive(): string {
      return ++reads === 1 ? "missing" : "turn";
    },
  });
  assert.ok(!outcome.success && outcome.value !== null);
  assert.equal(outcome.errors[0]?.axis, "decisive");
  assert.equal(outcome.errors[0]?.value, "missing");
  assert.equal(reads, 1);
  const direct: ReturnType<typeof prepare> = prepare(context);
  assert.ok(direct.success);
  assert.equal(direct.value.decisive, "turn");
});

test("a reached layer extends its context before reading the operand without observing settlement", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  delete context.settled;
  const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human<"hold">({
    type: "human",
    timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1 }] } },
    base: { type: "prepared", index: 0 },
    parts: [{ type: "input", operation: "add", index: 0, over: [0] }],
    policy: {},
  });
  const reads: string[] = [];
  const result: ReturnType<typeof prepare> = readAuthoredHumanMotion(context, (active: IAutoMovieMotionHumanActionContext): ReturnType<typeof prepare> => {
    Object.defineProperty(active, "beneath", {
      get(): readonly IAutoMovieMotionHumanPreparedPart[] {
        reads.push("beneath");
        return [];
      },
    });
    return prepare(active, {
      parts: [prepareHumanPart({})],
      get operands(): readonly IAutoMovieMotionHumanOperand<"hold" | "start" | "end">[] {
        reads.push("angles");
        return [{ type: "add", props: { start: "hold", end: "end", angles: { head: [3, 0, 0] } } }] as const;
      },
    });
  }, (): void => {
    reads.push("settled");
  });
  assert.ok(result.success);
  assert.deepEqual(reads, ["beneath", "angles"]);
});

function finding(axis: string, severity: IAutoMovieMotionError["severity"]): IAutoMovieMotionError {
  return toHumanMotionError({
    kind: "parameter",
    axis,
    value: -1,
    reason: "The interval ends before it starts.",
    fix: "Move the end after the start.",
  }, 0.5, undefined, severity);
}
