import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionCompiler } from "../../../index";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import { PLANNED_EVENTS_ON_REFUSAL } from "../../part-composition/PLANNED_EVENTS_ON_REFUSAL";
import { motionCompilerEntry } from "../../test/motions/motionCompilerEntry";

const grip: IAutoMovieMotionHumanPreparedContact["support"] = {
  kind: "person", subject: "partner", type: "region", region: "palmRight",
};
const error: IAutoMovieMotionError = toHumanMotionError({
  kind: "parameter", axis: "arm", value: -1, reason: "Arm refused.", fix: "Admit the arm first.",
});

test("a success guard preserves the original context and delays a contact until both instants", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<"approach" | "grip" | "leave">> =
    AutoMovieMotionCompiler.human<"approach" | "grip" | "leave">({
      type: "human", timing: { type: "sequence", props: { phases: [
        { name: "approach", length: 1, fixed: true }, { name: "grip", length: 2, fixed: true },
        { name: "leave", length: 1, fixed: true },
      ] } },
      base: { type: "prepared", index: 0 },
      parts: [{ type: "prepared", index: 1 }, { type: "input", operation: "contact", index: 0, requires: [1] }],
      policy: {},
    });
  const base: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({});
  const yields: readonly ["head"] = ["head"];
  const partial: ReturnType<typeof prepare> = prepare(context, {
    parts: [base, { success: false, value: null, errors: [error] }],
    get operands(): never { throw new Error("The arm cannot reach."); }, yields,
  });
  assert.ok(!partial.success && partial.value !== null);
  assert.equal(partial.value.yields, yields);
  assert.equal(partial.errors[0], error);
  assert.deepEqual(partial.value.contacts, []);
  const order: string[] = [];
  const complete: ReturnType<typeof prepare> = prepare(context, {
    parts: [base, base], yields, operands: [{
      type: "contact", props: {
        part: "rightHand", kind: "grip",
        get start(): "grip" { order.push("start"); return "grip"; },
        get end(): "leave" { order.push("end"); return "leave"; },
        get support(): typeof grip { order.push("support"); return grip; },
      },
    }],
  });
  assert.ok(complete.success);
  assert.equal(complete.value.yields, yields);
  assert.deepEqual(order, ["start", "end", "support"]);
  assert.equal(complete.value.contacts.length, 1);
  const contact: IAutoMovieMotionHumanPreparedContact = complete.value.contacts[0]!;
  assert.equal(contact.part, "rightHand");
  assert.equal(contact.kind, "grip");
  assert.equal(contact.support, grip);
  // The quarter and three-quarter shares are exact binary rationals.
  assert.equal(contact.start, 0.25);
  assert.equal(contact.end, 0.75);
  // Distinct seconds can round to the same interior share, even when the
  // prepared timeline itself retains both instants. No epsilon is involved.
  for (const [approach, gripLength, leave, field] of [
    [1.5, Number.EPSILON, 2.475 - 1.5000000000000002, "end"],
    [1e-180, 1e-180, 1e180, "start"],
  ] as const) {
    const collapsed: ReturnType<typeof prepare> = prepare(context, {
      parts: [base, base], lengths: { approach, grip: gripLength, leave },
      operands: [{
        type: "contact", props: {
          part: "rightHand", kind: "grip", start: "grip", end: "leave",
          get support(): never { throw new Error("The clock lost a contact boundary."); },
        },
      }],
    });
    assert.ok(!collapsed.success);
    assert.equal(collapsed.errors[0]!.axis, `operands[0].props.${field}`);
    assert.deepEqual(collapsed.errors[0]!.value, [approach, approach + gripLength]);
  }
  for (const end of ["leave", "grip"] as const) {
    const edge: ReturnType<typeof prepare> = prepare(context, {
      parts: [base, base], operands: [{
        type: "contact", props: {
          part: "rightHand", kind: "grip", start: "leave", end,
          get support(): typeof grip {
            assert.equal(end, "leave");
            return grip;
          },
        },
      }],
    });
    if (end === "leave") {
      assert.ok(edge.success);
      assert.equal(edge.value.contacts[0]!.end, edge.value.contacts[0]!.start);
    } else {
      assert.ok(!edge.success);
      assert.equal(edge.errors[0]!.axis, "operands[0].props.end");
      assert.equal(edge.value?.contacts.length, 0);
    }
  }
});

test("a shortened refusal never reads complete clocks or outgoing policy", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<string>> = AutoMovieMotionCompiler.human<string>({
    type: "human", timing: { type: "summary", index: 0 }, base: { type: "prepared", index: 0 },
    parts: [], policy: {},
  });
  const prefix: IAutoMovieMotionEvent = { name: "roll", time: 0.25 };
  const planned: IAutoMovieMotionEvent[] = [];
  const balance: IAutoMovieMotionHumanBalance = { by: "trunk", from: { event: "roll" }, to: { event: "end" } };
  const result: ReturnType<typeof prepare> = prepare(context, {
    family: "roll", balance, balanceWindow: null,
    summaries: [{ end: 0.375, events: (): IAutoMovieMotionEvent[] => planned }],
    parts: [{ success: false, value: prepareHumanPart({ events: [prefix] }), errors: [error] }],
    get clocks(): never { throw new Error("A full clock would invent unused instants."); },
    get interrupts(): never { throw new Error("A refusal cannot offer interrupts."); },
    get decisive(): never { throw new Error("No decisive event is published."); },
  });
  assert.ok(!result.success && result.value !== null);
  assert.equal(result.value.end, 0.375);
  assert.equal(result.value.family, "roll");
  assert.equal(result.value.balance, balance);
  assert.equal(result.value.balanceWindow, null);
  assert.deepEqual(result.value.events, [prefix]);
  assert.equal(Object.getOwnPropertyDescriptor(result.value, PLANNED_EVENTS_ON_REFUSAL)?.value, planned);
  assert.equal(result.errors[0], error);
});

test("stages gate publication, share a layer and preserve independent suffix findings", async (): Promise<void> => {
  type Instant = "start" | "pulse" | "end";
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const base: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({});
  const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<"pulse">> = AutoMovieMotionCompiler.human<"pulse">({
    type: "human", timing: { type: "sequence", props: { phases: [{ name: "pulse", length: 1, fixed: true }] } },
    base: { type: "prepared", index: 0 },
    stages: [{ operation: "contact", index: 0, extend: [0, 1] }, { operation: "of", index: 1 }],
    parts: [
      { type: "slot", slot: 1 },
      { type: "input", operation: "gripOn", index: 2 }, { type: "input", operation: "gripOn", index: 3 },
      { type: "slot", slot: 2, events: "omit" },
    ], policy: { family: "test" },
  });
  const contact: IAutoMovieMotionHumanOperand<Instant> = {
    type: "contact", props: { part: "rightHand", kind: "grip", start: "start", end: "end", support: grip },
  };
  function pulse(end: Instant): IAutoMovieMotionHumanOperand<Instant> {
    return { type: "of", props: {
      start: "start", end, count: 2, stroke: { type: "joint", angles: { chest: [4, 0, 0] } }, events: "beat",
    } };
  }
  const reads: string[] = [];
  const stop: ReturnType<typeof prepare> = prepare(context, {
    parts: [base],
    get operands(): readonly IAutoMovieMotionHumanOperand<Instant>[] {
      reads.push("stage");
      return [contact, pulse("start")];
    },
    get yields(): never { throw new Error("Policy precedes successful prerequisites."); },
  });
  assert.ok(!stop.success && stop.value !== null);
  assert.deepEqual(reads, ["stage", "stage"]);
  assert.equal(stop.errors.length, 1);
  assert.equal(stop.value.family, "test");
  assert.equal(stop.value.contacts[0]?.support, grip);
  const receivers: IAutoMovieMotionHumanActionContext[] = [];
  const binding: IAutoMovieMotionHumanBinding<"pulse"> = {
    parts: [base], operands: [contact, pulse("end"),
      { type: "gripOn", props: { side: "left", time: "pulse", target: { type: "site", entity: "left", site: "handle" } } },
      { type: "gripOn", props: { side: "right", time: "pulse", target: { type: "site", entity: "right", site: "handle" } } },
    ],
  };
  const attempted: ReturnType<typeof prepare> = prepare({
    ...context,
    prop(this: IAutoMovieMotionHumanActionContext, subject: string): ReturnType<typeof context.prop> {
      receivers.push(this);
      reads.push(subject);
      return context.prop(subject);
    },
  }, binding);
  assert.ok(!attempted.success);
  assert.deepEqual(reads.slice(2), ["left", "left", "right", "right"]);
  assert.equal(attempted.errors.length, 2);
  for (const receiver of receivers) assert.equal(receiver, receivers[0]);
  assert.equal(receivers[0]!.beneath?.[0], base);
  assert.equal(receivers[0]!.beneath?.[1]?.contacts[0]?.support, grip);
});

test("successful stage events can be omitted from one publication without changing repeated use", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const turn: IAutoMovieMotionHumanOperand<"start" | "end"> = {
    type: "of", props: {
      start: "start", end: "end", count: 2, stroke: { type: "joint", angles: { chest: [4, 0, 0] } }, events: "beat",
    },
  };
  const log: string[] = [];
  for (const omit of [false, true]) {
    const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<"pulse">> = AutoMovieMotionCompiler.human<"pulse">({
      type: "human", timing: { type: "sequence", props: {
        phases: [{ name: "pulse", length: 1, event: false, fixed: true }],
      } },
      base: { type: "enteredStanding", props: {} }, stages: [{ operation: "of", index: 0 }],
      parts: [
        { type: "input", operation: "lookTilt", index: 1 },
        { type: "slot", slot: 1, ...(omit && { events: "omit" as const }) },
      ],
      policy: {},
    });
    const result: ReturnType<typeof prepare> = prepare(context, {
      get operands(): readonly IAutoMovieMotionHumanOperand<"start" | "end">[] {
        log.push("operand");
        return [turn, { type: "lookTilt", props: { start: "start", end: "end", rise: 0.2, fall: 0.2, roll: 5 } }];
      },
    });
    assert.ok(result.success);
    assert.deepEqual(result.value.events.map((event: IAutoMovieMotionEvent): string => event.name),
      omit ? [] : ["beat1", "beat2"]);
  }
  assert.equal(log.length, 4);
});

test("invalid clock, stage and part references are collected before accessing any body", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<string>> = AutoMovieMotionCompiler.human<string>({
    type: "human", timing: { type: "summary", index: -1 },
    base: { type: "input", operation: "stand", index: 0, stopOnRefusal: true },
    stages: [{ operation: "lookTilt", index: -1, over: [1], extend: [2] }],
    parts: [
      { type: "input", operation: "contact", index: 1, requires: [2] },
      { type: "input", operation: "contact", index: 0, at: "beforeBase", stopOnRefusal: true, requires: [0], over: [1] },
    ],
    each: { index: -1, operations: ["poseKeys"] },
    tail: { type: "prepared", index: -1 }, policy: {},
  });
  const result: ReturnType<typeof prepare> = prepare(context, {
    get summaries(): never { throw new Error("Invalid declarations cannot read a clock."); },
    get operands(): never { throw new Error("Invalid declarations cannot solve an arm."); },
    get groups(): never { throw new Error("Invalid rows cannot read any input."); },
    get tails(): never { throw new Error("Invalid declarations cannot iterate an outcome list."); },
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((issue: IAutoMovieMotionError): string | undefined => issue.axis), [
    "timing.index", "base.type", "base.stopOnRefusal", "stages[0]", "stages[0].index", "stages[0].over[0]", "stages[0].extend[0]",
    "parts[0].type", "parts[0].requires[0]",
    "parts[1].type", "parts[1].stopOnRefusal", "parts[1].requires[0]", "parts[1].over[0]",
    "each.index", "each", "tail.index",
  ]);
});
