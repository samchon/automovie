import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartTravel,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { defaultsNumber } from "../../defaults/defaultsNumber";
import { baseTravel } from "../../base/baseTravel";
import { prepareHumanSupportedAction } from "../../base/prepareHumanSupportedAction";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import { PLANNED_EVENTS_ON_REFUSAL } from "../../part-composition/PLANNED_EVENTS_ON_REFUSAL";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { motionCompilerEntry } from "../../test/motions/motionCompilerEntry";
import { prepareHumanTravelClock } from "../../travel-actions/prepareHumanTravelClock";
import { retainHumanTravelClock } from "../../travel-actions/retainHumanTravelClock";
import { lowerHumanComposition } from "./lowerHumanComposition";
import type { IHumanCompositionSignature } from "./IHumanCompositionSignature";

type Instant = "start" | "hold" | "end";
type Operand = IAutoMovieMotionHumanOperand<Instant>;
type Outcome = IAutoMovieMotionHumanAuthoring.IPartOutcome;

function contact(name: string, reads: string[], refused: boolean = false): Operand {
  return {
    type: "contact",
    get props(): Extract<Operand, { type: "contact" }>["props"] {
      reads.push(name);
      return {
        part: "rightHand", kind: "grip", start: refused ? "end" : "start", end: "hold",
        support: { kind: "person", subject: name, type: "region", region: "palmRight" },
      };
    },
  };
}

test("a failed paired approach never binds the partner hold on the later gait", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const run: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> =
    AutoMovieMotionCompiler.human<"hold">({
      type: "human", timing: { type: "sequence", props: {
        phases: [{ name: "hold", length: 2, fixed: true }],
      } },
      base: { type: "prepared", index: 0 },
      parts: [
        { type: "input", operation: "reachBoth", index: 0 },
        { type: "input", operation: "meetingLink", index: 1, over: [0, 1] },
      ],
      policy: {},
    });
  const approach: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<"hold">> =
    prepareAuthoredHumanPhaseSequenceResult<"hold">(context, {
      phases: [{ name: "hold", length: 0.5, fixed: true }],
    });
  assert.ok(approach.success);
  const clock: IAutoMovieMotionHumanPhases<Instant> = approach.value;
  let activated: number = 0;
  const rejected: ReturnType<typeof run> = run(context, {
    parts: [prepareHumanPart({})],
    operands: [
      {
        type: "reachBoth",
        get clock(): typeof clock { ++activated; return clock; },
        props: {
          left: { side: "right", stages: [] },
          right: { side: "right", stages: [] },
        },
      },
      {
        type: "meetingLink",
        get props(): never { throw new Error("No partner fit before a successful approach"); },
      },
    ],
  });
  assert.ok(!rejected.success && rejected.value !== null);
  assert.equal(activated, 1);
  assert.deepEqual(rejected.errors.map((error: IAutoMovieMotionError): string => error.axis), ["left.side"]);
});

test("early prerequisites withhold policy and timing while an ordinary final refusal retains both", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const run: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human<"hold">({
    type: "human", timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1, fixed: true }] } },
    base: { type: "prepared", index: 0 },
    parts: [
      { type: "input", operation: "contact", index: 0, stopOnRefusal: true },
      { type: "input", operation: "contact", index: 1, stopOnRefusal: true },
      { type: "input", operation: "contact", index: 2 },
    ],
    policy: { family: "stroke", overlay: true },
  });
  function warning(axis: string): IAutoMovieMotionError {
    return toHumanMotionError({
      kind: "parameter", axis, value: 0, reason: "Limited excursion.", fix: "Allow a longer approach.",
    }, 0, undefined, "warning");
  }
  const timing: IAutoMovieMotionError = warning("timing");
  const base: IAutoMovieMotionError = warning("entry");
  for (const failure of [0, 1, 2, 3]) {
    const reads: string[] = [];
    const final: boolean = failure >= 2;
    const result: ReturnType<typeof run> = run(context, {
      parts: [{ success: true, value: prepareHumanPart({}), warnings: [base] }],
      operands: [0, 1, 2].map((i: number): Operand => contact(String(i), reads, failure === i)),
      get assemblyWarnings(): IAutoMovieMotionError[] {
        reads.push("timing");
        return [timing];
      },
      get interrupts(): Record<string, never> {
        reads.push("interrupts");
        return {};
      },
    });
    assert.equal(result.success, failure === 3);
    assert.ok(result.value !== null);
    assert.deepEqual(reads, [
      ...["0", "1", "2"].slice(0, failure + 1),
      ...(failure === 3 ? ["interrupts"] : []), ...(final ? ["timing"] : []),
    ]);
    assert.equal(result.value.contacts.length, failure);
    assert.equal(result.value.family, final ? "stroke" : undefined);
    assert.equal(result.value.overlay, final ? true : undefined);
    assert.equal(result.warnings?.length, final ? 2 : 1);
    if (final) assert.equal(result.warnings?.[0], timing);
    assert.equal(result.warnings?.[final ? 1 : 0], base);
    if (!result.success) assert.equal(result.errors[0]!.axis, `operands[${failure}].props.end`);
  }
});

test("a failed base projects the realized end without activating an unreachable continuation", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const failure: IAutoMovieMotionError = toHumanMotionError({
    kind: "base", axis: "surface", value: "edge", reason: "Cannot reach the edge.", fix: "Move closer.",
  });
  const part: IAutoMovieMotionHumanPreparedPart & { end: number } = { ...prepareHumanPart({}), end: 1 };
  for (const events of ["none", "throughEnd", "all"] as const) {
    const run: ReturnType<typeof AutoMovieMotionCompiler.human<string>> = AutoMovieMotionCompiler.human<string>({
      type: "human", timing: { type: "sequence", props: { phases: [
        { name: "opening", length: 1, fixed: true },
        { name: "edge", length: 1, fixed: true },
        { name: "unreachable", length: 1, fixed: true },
      ] } },
      base: { type: "prepared", index: 0 }, onBaseFailure: { events },
      parts: [{ type: "input", operation: "stand", index: 0 }], policy: {},
    });
    for (const value of [part, null]) {
      const result: ReturnType<typeof run> = run(context, {
        parts: [{ success: false, value, errors: [failure] }],
        get operands(): never { throw new Error("A rejected support cannot stand."); },
        get assemblyWarnings(): never { throw new Error("The action never completed."); },
      });
      assert.ok(!result.success);
      assert.equal(result.errors.length, 1);
      assert.equal(result.errors[0], failure);
      if (value === null) {
        assert.equal(result.value, null);
        continue;
      }
      assert.ok(result.value !== null);
      assert.equal(result.value.end, 1);
      const planned: readonly { name: string }[] =
        Object.getOwnPropertyDescriptor(result.value, PLANNED_EVENTS_ON_REFUSAL)!.value;
      assert.deepEqual(planned.map((event: { name: string }): string => event.name),
        events === "none" ? [] : events === "throughEnd" ? ["opening", "edge"] : ["opening", "edge", "unreachable"]);
    }
  }
});

test("pre-base reads keep their declared guard slots and publish in composition order", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const plan: ReturnType<typeof lowerHumanComposition<"hold", never>> = lowerHumanComposition<"hold", never>({
    type: "human",
    timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1, fixed: true }] } },
    base: { type: "prepared", index: 0 },
    parts: [
      { type: "input", operation: "contact", index: 0, at: "beforeBase" },
      { type: "input", operation: "contact", index: 1, requires: [1] },
    ],
    each: { at: "beforeBase", index: 0, operations: ["contact"] },
    policy: {},
  });
  const signatures: readonly IHumanCompositionSignature[] = plan.signatures;
  assert.deepEqual(signatures.map((s: IHumanCompositionSignature): string => s.type),
    ["sequence", "contact", "each", "prepared", "contact", "compose"]);
  assert.deepEqual(signatures[4]!.requires, [1]);
  assert.deepEqual(signatures[5]!.operands, [0, 3, 1, 4, 2]);
  const base: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({});
  let prior: ReturnType<typeof plan.prepare> | undefined;
  for (const count of [2, 0, 1]) {
    const reads: string[] = [];
    const group: Operand[] = Array.from({ length: count },
      (_: unknown, i: number): Operand => contact("row" + i, reads));
    const result: ReturnType<typeof plan.prepare> = plan.prepare(context, {
      get parts(): Outcome[] { reads.push("base"); return [base]; },
      operands: [contact("early", reads, count === 1), contact("later", reads)],
      groups: [group],
    });
    const rows: string[] = group.map((_: Operand, i: number): string => "row" + i);
    assert.deepEqual(reads, ["early", ...rows, "base", ...(count === 1 ? [] : ["later"])]);
    if (count === 1) {
      assert.ok(!result.success);
      assert.equal(result.errors.length, 1);
      assert.equal(result.errors[0]!.axis, "operands[0].props.end");
    } else {
      assert.ok(result.success);
      assert.deepEqual(result.value.contacts.map(({ support }: IAutoMovieMotionHumanPreparedContact): string =>
        support.kind === "person" ? support.subject : ""), ["early", "later", ...rows]);
      prior ??= result;
    }
  }
  assert.ok(prior?.success);
  assert.equal(prior.value.contacts.length, 4);
});

test("only complete nonempty rows share one layer after group admission", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const run: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human<"hold">({
    type: "human", timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1, fixed: true }] } },
    base: { type: "prepared", index: 0 }, parts: [],
    each: { index: 0, operations: ["contact", "contact"], over: [0] }, policy: {},
  });
  const order: string[] = [];
  Object.defineProperty(context, "beneath", {
    enumerable: false,
    get(): readonly IAutoMovieMotionHumanPreparedPart[] {
      order.push("layer");
      return [];
    },
  });
  for (const count of [0, 1, 4, 0]) {
    order.length = 0;
    const inputs: Operand[] = Array.from(
      { length: count }, (_: unknown, i: number): Operand => contact(String(i), order),
    );
    const result: ReturnType<typeof run> = run(context, {
      parts: [prepareHumanPart({})],
      get groups(): Operand[][] {
        order.push("group");
        return [inputs];
      },
    });
    assert.deepEqual(order, count === 4 ? ["group", "layer", "0", "1", "2", "3"] : ["group"]);
    if (count === 1) {
      assert.ok(!result.success);
      assert.deepEqual(result.errors.map((error: IAutoMovieMotionError): string => error.axis), ["groups[0]"]);
    } else {
      assert.ok(result.success);
      assert.deepEqual(result.value.contacts.map(({ support }: IAutoMovieMotionHumanPreparedContact): string =>
        support.kind === "person" ? support.subject : ""), count === 4 ? ["0", "1", "2", "3"] : []);
    }
  }
});

test("a repeated row admits its width before native operations and keeps suffix findings", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const run: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human<"hold">({
    type: "human", timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1, fixed: true }] } },
    base: { type: "prepared", index: 0 }, parts: [],
    each: { index: 0, operations: ["reachArm", "custodyCarry"] }, policy: {},
  });
  for (const count of [1, 4]) {
    const reads: string[] = [];
    const inputs: Operand[] = Array.from({ length: count },
      (_: unknown, i: number): Operand => contact(String(i), reads));
    const result: ReturnType<typeof run> = run(context, {
      parts: [prepareHumanPart({})],
      groups: [new Proxy(inputs, {
        get(target: Operand[], key: string | symbol): unknown {
          reads.push(String(key));
          return Reflect.get(target, key);
        },
      })],
    });
    assert.ok(!result.success);
    assert.deepEqual(reads, count === 1 ? ["length"] : ["length", "0", "1", "2", "3"]);
    assert.deepEqual(result.errors.map(({ axis }: IAutoMovieMotionError): string => axis),
      count === 1 ? ["groups[0]"] : ["groups[0][0]", "groups[0][1]", "groups[0][2]", "groups[0][3]"]);
  }
});

test("a reduced tail follows its iterator once while keeping the live physical interval", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const run: ReturnType<typeof AutoMovieMotionCompiler.human<string>> = AutoMovieMotionCompiler.human<string>({
    type: "human", timing: { type: "summary", index: 0 }, base: { type: "prepared", index: 0 },
    parts: [], tail: { type: "prepared", index: 0 }, policy: { physical: true },
  });
  const reads: string[] = [];
  const part: Outcome = prepareHumanPart({ events: [{ name: "tail", time: 0.5 }] });
  const tail: Outcome[] = new Proxy([part], {
    get(target: Outcome[], key: string | symbol): unknown {
      reads.push(String(key));
      if (key === Symbol.iterator) return target[Symbol.iterator].bind(target);
      throw new Error("Opaque tails are iterables.");
    },
  });
  const binding: IAutoMovieMotionHumanBinding<string> = {
    parts: [prepareHumanPart({})], tails: [tail], physicalWindow: null,
    summaries: [{ end: 1, events: (): [] => [] }],
  };
  const result: ReturnType<typeof run> = run(context, binding);
  assert.ok(result.success);
  assert.deepEqual(reads, [String(Symbol.iterator)]);
  assert.equal(result.value.events.length, 1);
  assert.equal(result.value.events[0]!.name, "tail");
  // The tail event is copied without time conversion.
  assert.equal(result.value.events[0]!.time, 0.5);
  assert.equal(result.value.physical, true);
  assert.equal(result.value.physicalWindow, null);
});

test("a refused hang still collects each independent closure in order after defaults", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const run: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human<"hold">({
    type: "human", timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1, fixed: true }] } },
    base: { type: "input", operation: "hang", index: 0 },
    parts: [{ type: "prepared", index: 0 }],
    each: { index: 0, operations: ["handClose"] }, policy: {},
  });
  const order: string[] = [];
  const result: ReturnType<typeof run> = run(context, {
    operands: [{ type: "hang", get props(): { stances: [] } { order.push("hang"); return { stances: [] }; } }],
    get parts(): Outcome[] { order.push("defaults"); return [prepareHumanPart({})]; },
    groups: [(["left", "right"] as const).map((side: "left" | "right"): Operand => ({
      type: "handClose",
      get props(): Extract<Operand, { type: "handClose" }>["props"] {
        order.push(side);
        return {
          side, target: { type: "site", entity: "ladder", site: "rung1" },
          start: "start", open: { start: side === "left" ? "start" : "end" },
        };
      },
    }))],
  });
  assert.deepEqual(order, ["hang", "defaults", "left", "right"]);
  assert.ok(!result.success && result.value === null);
  assert.deepEqual(result.errors.map((error: IAutoMovieMotionError): string => error.axis),
    ["stances", "open.from", "open.from"]);
  // Exact authored opening seconds distinguish otherwise identical findings.
  assert.equal(result.errors[1]!.value, 0);
  assert.equal(result.errors[2]!.value, 1);
});

test("a guarded row waits for its support and reach, then preserves independent closure findings", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const run: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human<"hold">({
    type: "human", timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1, fixed: true }] } },
    base: { type: "prepared", index: 0 },
    parts: [{ type: "input", operation: "contact", index: 0, at: "beforeBase" }],
    each: { index: 0, operations: ["handClose"], over: [0, 1] },
    policy: {},
  });
  for (const refused of [true, false]) {
    const order: string[] = [];
    const result: ReturnType<typeof run> = run(context, {
      operands: [contact("reach", order, refused)],
      get parts(): Outcome[] { order.push("base"); return [prepareHumanPart({})]; },
      get groups(): Operand[][] {
        order.push("group");
        return [[{
          type: "handClose",
          props: { side: "left", target: { type: "site", entity: "unknown", site: "grip" }, start: "end" },
          approach: {
            start: "start",
            get joints(): Record<string, never> { order.push("aperture"); return {}; },
          },
        }, {
          type: "handClose",
          get props(): Extract<Operand, { type: "handClose" }>["props"] {
            order.push("right");
            return { side: "right", target: { type: "site", site: "upperArmLeft" }, start: "start", open: { start: "end" } };
          },
          get events(): never { throw new Error("A failed closure has no events to suppress."); },
        }]];
      },
    });
    assert.ok(!result.success);
    assert.deepEqual(order, refused ? ["reach", "base"] : ["reach", "base", "group", "aperture", "right"]);
    assert.equal(result.errors.length, refused ? 1 : 2);
    assert.equal(result.errors[result.errors.length - 1]!.axis, refused ? "operands[0].props.end" : "open.from");
  }
});

test("supported publication may omit beat events without hiding the support's own contacts", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const timed: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<"hold">> =
    prepareAuthoredHumanPhaseSequenceResult<"hold">(context, {
      phases: [{ name: "hold", length: 1, fixed: true }],
    });
  assert.ok(timed.success);
  const base: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({ events: [{ name: "touch", time: 0.5 }] });
  const failure: IAutoMovieMotionError = toHumanMotionError({
    kind: "parameter", axis: "support", value: -1, reason: "Missing support.", fix: "Place the stance.",
  }, 0);
  for (const mode of ["omit", "bound"] as const) {
    const run: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human<"hold">({
      type: "human", timing: { type: "supported", index: 0, events: mode },
      base: { type: "prepared", index: 0 }, parts: [], policy: {},
    });
    for (const state of ["retain", "reject", "omit"] as const) {
      const reads: string[] = [];
      const result: ReturnType<typeof run> = run(context, {
        clocks: [{
          ...timed.value,
          events(): IAutoMovieMotionEvent[] { reads.push("clock"); return [{ name: "beat", time: 0.25 }]; },
        }],
        parts: [state === "reject" ? { success: false, errors: [failure], value: base } : base],
        get omitPhaseEvents(): boolean { reads.push("decision"); return state === "omit"; },
      });
      const ask: boolean = mode === "bound" && state !== "reject";
      const retain: boolean = ask && state === "retain";
      assert.deepEqual(reads, retain ? ["decision", "clock"] : ask ? ["decision"] : []);
      assert.equal(result.success, state !== "reject");
      assert.ok(result.value !== null);
      assert.deepEqual(result.value.events.map((event: IAutoMovieMotionEvent): string => event.name),
        retain ? ["beat", "touch"] : ["touch"]);
    }
  }
});

test("a refused turn observes entry but never publishes it or visits later layers", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const timed: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<"hold">> =
    prepareAuthoredHumanPhaseSequenceResult<"hold">(context, {
      phases: [{ name: "hold", length: 1, fixed: true }],
    });
  assert.ok(timed.success);
  const plan: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human<"hold">({
    type: "human", timing: { type: "prepared", index: 0 },
    base: { type: "entered", props: {} },
    parts: [
      { type: "input", operation: "trunkTurn", index: 0, abortOnRefusal: true },
      { type: "input", operation: "contact", index: 1 },
    ],
    policy: {},
  });
  const order: string[] = [];
  const result: ReturnType<typeof plan> = plan({
    ...context,
    get carrier(): typeof context.carrier { order.push("entry"); return context.carrier; },
  }, {
    clocks: [timed.value],
    operands: [{
      type: "trunkTurn",
      get props(): Extract<Operand, { type: "trunkTurn" }>["props"] {
        order.push("turn");
        return { start: "start", end: "end", rise: 0.25, fall: 0.25, by: { type: "yaw", degrees: 3600 } };
      },
    }, contact("later", order)],
    get interrupts(): never { throw new Error("No published cuts on a refused turn"); },
  });
  assert.ok(!result.success && result.value === null);
  assert.equal(result.errors[0]!.axis, "by.degrees");
  assert.deepEqual(order.slice(0, 2), ["entry", "turn"]);
  assert.ok(!order.includes("later"));
});

test("only reached layers contribute defaults to the current stance", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const plan: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human<"hold">({
    type: "human", timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1, fixed: true }] } },
    base: { type: "input", operation: "stand", index: 0 },
    onBaseFailure: { events: "none" }, bindBaseDefaults: true,
    parts: [
      { type: "input", operation: "contact", index: 1 },
      { type: "input", operation: "add", index: 2, requires: [1] },
    ],
    policy: {},
  });
  const uses: ReturnType<typeof defaultsNumber>["use"][] = [];
  const order: string[] = [];
  const input: IAutoMovieMotionHumanBinding<"hold"> = {
    operands: [
      { type: "stand", props: {} },
      contact("fit", order),
      {
        type: "add",
        get props(): Extract<Operand, { type: "add" }>["props"] {
          order.push("add");
          const angle: ReturnType<typeof defaultsNumber> = defaultsNumber(context, { key: "stretch.overheadElbow" });
          uses.push(angle.use);
          return { start: "start", end: "end", rise: 0.25, fall: 0.25, angles: { rightLowerArm: [angle.value, 0, 0] } };
        },
      },
    ],
    get baseDefaults(): typeof uses { order.push("publish"); return uses; },
  };
  const first: ReturnType<typeof plan> = plan(context, input);
  assert.ok(first.success);
  const original: typeof uses[number] = uses[0]!;
  uses.length = 0;
  const second: ReturnType<typeof plan> = plan(context, {
    operands: [{ type: "stand", props: {} }, contact("refused", order, true), input.operands![2]!],
    get baseDefaults(): typeof uses { order.push("publish"); return uses; },
  });
  assert.deepEqual(order, ["fit", "add", "publish", "refused", "publish"]);
  assert.ok(!second.success && second.value !== null);
  assert.ok(first.value.defaults.includes(original));
  assert.ok(!second.value.defaults.includes(original));
});

test("both overhead courses validate before entry but publish after it", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const run: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human<"hold">({
    type: "human", timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1, fixed: true }] } },
    base: { type: "prepared", index: 0 },
    parts: [{ type: "input", operation: "reachOverHead", index: 0, at: "beforeBase" }], policy: {},
  });
  for (const kind of ["shell", "loop"] as const) {
    const order: string[] = [];
    const result: ReturnType<typeof run> = run(context, {
      get parts(): Outcome[] { order.push("entry"); return [prepareHumanPart({})]; },
      operands: [{
        type: "reachOverHead",
        get props(): Extract<Operand, { type: "reachOverHead" }>["props"] {
          order.push(kind);
          const times: { lifted: "start"; placed: "end"; release: "end" } =
            { lifted: "start", placed: "end", release: "end" };
          return kind === "shell"
            ? { prop: "helmet", wear: "wear", times }
            : { type: "neckLoop", prop: "medal", partner: "receiver", times };
        },
      }],
    });
    assert.deepEqual(order, [kind, "entry"]);
    assert.ok(!result.success && result.value !== null);
    assert.equal(result.errors.length, 1);
    assert.equal(result.errors[0]!.axis, "times");
    assert.match(result.errors[0]!.reason, new RegExp(`the ${kind} must lift`));
  }
});

test("a late stepping turn retains its clock warning and stance without running dependents", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const clock: ReturnType<typeof prepareHumanTravelClock> = prepareHumanTravelClock(context, { seconds: 1.5 });
  assert.ok(clock.success);
  type Phase = "move" | "wait" | "hold";
  const run: ReturnType<typeof AutoMovieMotionCompiler.human<Phase>> = AutoMovieMotionCompiler.human<Phase>({
    type: "human", timing: { type: "supported", index: 0 },
    base: { type: "input", operation: "stepLocomote", index: 0 },
    parts: [{ type: "prepared", index: 0 }], policy: {},
  });
  const warning: IAutoMovieMotionError = toHumanMotionError({
    kind: "parameter", axis: "clock", value: 0, reason: "Timing adjusted.", fix: "Allow more time.",
  }, 0, undefined, "warning");
  const order: string[] = [];
  const result: ReturnType<typeof run> = run(context, {
    clocks: [clock.value],
    operands: [{
      type: "stepLocomote",
      props: {
        start: "move", end: "hold", mode: "walk", turn: "step",
        get facing(): { type: "yaw"; yaw: number } { order.push("turn"); return { type: "yaw", yaw: 90 }; },
      },
      timing: { get warnings(): IAutoMovieMotionError[] { order.push("clock"); return [warning]; } },
    }],
    get parts(): never { throw new Error("Unreached continuation"); },
    get interrupts(): never { throw new Error("Unreached cuts"); },
  });
  assert.deepEqual(order, ["turn", "clock"]);
  assert.ok(!result.success && result.value !== null);
  assert.equal(result.errors[0]!.axis, "end");
  assert.equal(result.warnings?.[0], warning);
  assert.equal(result.warnings?.filter((entry: IAutoMovieMotionError): boolean => entry === warning).length, 1);
  assert.equal(result.value.events.length, 0);
  // The retained end copies the admitted deadline in seconds.
  assert.equal(result.value.end, 1.5);
});

test("a refused second leg keeps physical contact seconds on either supported preview clock", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  type Phase = "first" | "resume";
  type Travel = IAutoMovieMotionHumanPartTravel<Phase | "start" | "end">;
  const timed: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<Phase>> =
    prepareAuthoredHumanPhaseSequenceResult<Phase>(context, { phases: [
      { name: "first", length: 8, fixed: true, event: false },
      { name: "resume", length: 0.01, fixed: true },
    ] });
  assert.ok(timed.success);
  const phases: typeof timed.value = timed.value;
  function floor(x: number): IAutoMovieMotionFrameTargetWorld {
    return { type: "world", transform: {
      position: { x, y: 0, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
    } };
  }
  const props: Travel["props"] = {
    start: "start", end: "end", target: floor(2), arrivalFacing: "path",
    pass: { target: floor(0), time: "resume" },
  };
  const raw: ReturnType<typeof baseTravel> = baseTravel(context, { ...props, phases });
  assert.ok(!raw.success && raw.value !== null);
  assert.equal(raw.errors[0]!.axis, "to");
  assert.ok(raw.value.contacts.length > 0);
  const direct: ReturnType<typeof prepareHumanSupportedAction> = prepareHumanSupportedAction(
    context, phases, retainHumanTravelClock(raw, phases.end),
    (): never => { throw new Error("No second-leg continuation"); },
  );
  assert.ok(!direct.success && direct.value !== null);
  const run: ReturnType<typeof AutoMovieMotionCompiler.human<Phase>> = AutoMovieMotionCompiler.human<Phase>({
    type: "human", timing: { type: "supported", index: 0 },
    base: { type: "input", operation: "travel", index: 0 }, parts: [], policy: {},
  });
  const warning: IAutoMovieMotionError = toHumanMotionError({
    kind: "parameter", axis: "window", value: 0, reason: "Timing adjusted.", fix: "Allow more time.",
  }, 0, undefined, "warning");
  for (const shortened of [true, false]) {
    const result: ReturnType<typeof run> = run(context, {
      clocks: [phases], operands: [{
        type: "travel", props, ...(shortened ? { retain: "trackEnd" as const } : {}),
        prior: [{ warnings: [warning] }, { warnings: [warning] }, timed],
      }],
      get decisive(): never { throw new Error("No final arrival"); },
    });
    assert.ok(!result.success && result.value !== null);
    const preview: typeof result.value = result.value;
    assert.equal(result.errors.length, direct.errors.length);
    assert.equal(result.errors[0]!.axis, direct.errors[0]!.axis);
    assert.equal(result.warnings?.[0], warning);
    assert.equal(result.warnings?.[1], warning);
    assert.equal(result.warnings?.length, 2 + (timed.warnings?.length ?? 0) + (direct.warnings?.length ?? 0));
    // Both boundaries are existing clock instants and must be copied exactly.
    assert.equal(preview.end, shortened ? direct.value.end : phases.end);
    assert.equal(preview.end, shortened ? 8 : 8.01);
    assert.equal(preview.contacts.length, raw.value.contacts.length);
    for (const [index, contact] of preview.contacts.entries()) {
      const original: IAutoMovieMotionHumanPreparedContact = raw.value.contacts[index]!;
      assert.equal(contact.part, original.part);
      assert.equal(contact.kind, original.kind);
      for (const edge of ["start", "end"] as const) {
        // Two divisions and two products bound the seconds roundoff by four epsilons.
        assert.ok(Math.abs(contact[edge] * preview.end - original[edge] * phases.end) <= 4 * Number.EPSILON * phases.end);
        if (shortened) assert.equal(contact[edge], direct.value.contacts[index]![edge]);
      }
    }
  }
  const wrong: ReturnType<typeof AutoMovieMotionCompiler.human<Phase>> = AutoMovieMotionCompiler.human<Phase>({
    type: "human", timing: { type: "supported", index: 0 }, base: { type: "prepared", index: 0 },
    parts: [{ type: "input", operation: "travel", index: 0 }], policy: {},
  });
  const invalid: ReturnType<typeof wrong> = wrong(context, {
    clocks: [phases], parts: [prepareHumanPart({})],
    operands: [{ type: "travel", retain: "trackEnd", get props(): never { throw new Error("No nested fit"); } }],
  });
  assert.ok(!invalid.success);
  assert.equal(invalid.errors[0]!.axis, "operands[0].retain");
});

test("a standing entry cannot swing, and a failed point suppresses only the guarded swipe", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const run: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human<"hold">({
    type: "human", timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1, fixed: true }] } },
    base: { type: "input", operation: "swing", index: 0 },
    parts: [
      { type: "input", operation: "reachPoint", index: 1 },
      { type: "input", operation: "traceSwipe", index: 2, requires: [1] },
      { type: "input", operation: "traceSwipe", index: 3 },
    ],
    policy: {},
  });
  const target: { type: "site"; entity: string; site: string } = {
    type: "site",
    get entity(): never { throw new Error("No valid request reached scene binding"); },
    site: "panel",
  };
  const result: ReturnType<typeof run> = run(context, {
    operands: [
      { type: "swing", props: {
        holds: [{ effector: { type: "hand", side: "left" }, target }],
        start: "start", end: "end", amplitude: 30,
      } },
      { type: "reachPoint", props: { side: "right", target, times: { point: "end", relax: "hold" } } },
      { type: "traceSwipe", get props(): never { throw new Error("Refused prerequisite"); } },
      { type: "traceSwipe", props: {
        side: "right", screen: target, from: -0.6, to: 0.6, at: ["hold", "end"],
      } },
    ],
  });
  assert.ok(!result.success && result.value === null);
  assert.deepEqual(result.errors.map((error: IAutoMovieMotionError): string => error.axis),
    ["base", "times", "from", "to"]);
  assert.equal(result.errors[0]!.value, "standing");
});

test("independent body, custody and airborne refusals keep their native causes and reached clock warnings", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const run: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human<"hold">({
    type: "human", timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1, fixed: true }] } },
    base: { type: "entered", props: {} }, parts: [], policy: {},
    each: { index: 0, operations: [
      "crawlDown", "fly", "custodyCradle", "standUp", "flightBounce", "flightLand", "flightSwing",
    ] },
  });
  const floor: IAutoMovieMotionFrameTargetWorld = {
    type: "world", transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const warning: IAutoMovieMotionError = toHumanMotionError({
    kind: "parameter", axis: "clock", value: 0, reason: "Timing adjusted.", fix: "Allow more time.",
  }, 0, undefined, "warning");
  const result: ReturnType<typeof run> = run(context, {
    groups: [[
      { type: "crawlDown", props: { start: "start", palms: "start", end: "end" } },
      { type: "fly", props: { start: "start", end: "end", route: [floor.transform.position] } },
      { type: "custodyCradle", props: { time: "hold", crook: "left", prop: "carrier" } },
      { type: "standUp", props: { times: { seatOff: "hold", standing: "end" } } },
      { type: "flightBounce", props: {
        start: "start", end: "end", bed: floor, stiffness: { linear: 1000, cubic: 0 },
        keep: 0.5, push: 0.3, apex: 0.4, count: 1,
      } },
      { type: "flightLand", props: { time: "end", end: "end", feet: "both" }, timing: { warnings: [warning] } },
      { type: "flightSwing", props: {
        start: "start", release: "hold", end: "end",
        anchor: floor, landing: floor, rope: { type: "site", entity: "rope", site: "grip" },
      } },
    ]],
  });
  assert.ok(!result.success && result.value !== null);
  assert.deepEqual(result.errors.map((error: IAutoMovieMotionError): string => error.axis),
    ["palms", "route", "prop", "base", "bed", "end", "anchor"]);
  assert.equal(result.value.events.length, 0);
  assert.equal(result.warnings?.filter((entry: IAutoMovieMotionError): boolean => entry === warning).length, 1);
});

test("native row refusals retain their own cause and the order of every independent finding", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const run: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human<"hold">({
    type: "human", timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1, fixed: true }] } },
    base: { type: "prepared", index: 0 }, parts: [], policy: {},
    each: { index: 0, operations: [
      "traceAlong", "support", "poseKeys", "lieDown", "custodyShare",
      "custodyPlace", "custodyMove", "handDriveHeld",
    ] },
  });
  const frame: { type: "site"; entity: string; site: string } = { type: "site", entity: "bench", site: "top" };
  const result: ReturnType<typeof run> = run(context, {
    parts: [prepareHumanPart({})],
    groups: [[
      { type: "traceAlong", props: {
        effector: { type: "hand", side: "left" }, frame, path: { type: "polyline", points: [] },
        start: "hold", end: "hold",
      } },
      { type: "support", props: { contacts: [] } },
      { type: "poseKeys", props: { keys: [] } },
      { type: "lieDown", props: { start: "start", route: [] } },
      { type: "custodyShare", props: { prop: "shared", holders: [], path: [], frame } },
      { type: "custodyPlace", props: {
        prop: "cup", side: "right", target: { type: "rest", on: frame }, start: "start", time: "hold", end: "end",
      } },
      { type: "custodyMove", props: { prop: "brush", lead: "left", path: [], frame } },
      { type: "handDriveHeld", props: {
        prop: "button", side: "right", by: { digit: "index", site: "key" },
        start: "start", time: "hold", holdEnd: "hold", end: "end",
      } },
    ]],
  });
  assert.ok(!result.success && result.value !== null);
  assert.deepEqual(result.errors.map((error: IAutoMovieMotionError): string => error.axis),
    ["end", "contacts", "keys", "route", "path", "prop", "prop", "prop"]);
  assert.deepEqual(result.errors.slice(-3).map((error: IAutoMovieMotionError): unknown => error.value),
    ["cup", "brush", "button"]);
});

test("handover and drop run after entry and a refused release still reaches the shaping hand", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const log: string[] = [];
  const meeting: IAutoMovieMotionHumanMeeting.IShared = {
    time: 0.5, frames: {},
    meeting: {
      kind: "handover", frame: { origin: { x: 0, y: 0, z: 0 }, yaw: 0 },
      contacts: {}, instants: { ready: 0, stroke: 0.5, relax: 1 }, solid: false,
      roles: [{ name: "giver", subject: "another" }],
    },
  };
  const run: ReturnType<typeof AutoMovieMotionCompiler.human<"contact" | "release">> =
    AutoMovieMotionCompiler.human<"contact" | "release">({
      type: "human", timing: { type: "sequence", props: { phases: [
        { name: "contact", length: 0.5, fixed: true },
        { name: "release", length: 0.5, fixed: true },
      ] } },
      base: { type: "prepared", index: 0 },
      parts: [
        { type: "input", operation: "custodyGive", index: 0 },
        { type: "input", operation: "custodyReceive", index: 1 },
        { type: "input", operation: "custodyLaunch", index: 2 },
        { type: "input", operation: "handShape", index: 3 },
      ], policy: {},
    });
  const result: ReturnType<typeof run> = run(context, {
    get parts(): Outcome[] { log.push("entry"); return [prepareHumanPart({})]; },
    operands: [
      { type: "custodyGive", props: {
        get side(): "left" { log.push("give"); return "left"; }, meeting,
      } },
      { type: "custodyReceive", props: {
        get side(): "right" { log.push("receive"); return "right"; }, meeting,
      } },
      { type: "custodyLaunch", props: {
        get prop(): string { log.push("release"); return "coin"; },
        sides: ["right"], time: "release", aim: { type: "inherit" },
      } },
      { type: "handShape", props: {
        get side(): "right" { log.push("shape"); return "right"; },
        shape: "relaxed", start: "release",
      } },
    ],
  });
  assert.deepEqual(log, ["entry", "give", "receive", "release", "shape"]);
  assert.ok(!result.success && result.value !== null);
  assert.deepEqual(result.errors.map((error: IAutoMovieMotionError): unknown => [error.axis, error.value]),
    [["prop", "left"], ["meeting", context.subject], ["prop", "coin"]]);
  assert.deepEqual(result.value.tracks, []);
});


test("brace and glide validate their opening before observing contacts or a continuation", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const prior: IAutoMovieMotionError = toHumanMotionError({
    kind: "parameter", axis: "clock", value: 0, reason: "Shortened.", fix: "Allow more time.",
  });
  const cases: readonly [Operand, string][] = [
    [{
      type: "brace",
      props: { time: "start" },
      anticipation: { get target(): never { throw new Error("No accepted set instant."); } },
    }, "time"],
    [{
      type: "glide",
      timing: { warnings: [prior] },
      props: {
        crouch: -1,
        on: {
          type: "runner", start: "start", end: "end", path: [{ x: 0, y: 0, z: 1 }], speed: 2,
          get feet(): never { throw new Error("No accepted stance."); },
        },
      },
    }, "crouch"],
  ];
  for (const [operand, axis] of cases) {
    const run: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human<"hold">({
      type: "human", timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1, fixed: true }] } },
      base: { type: "input", operation: operand.type, index: 0 },
      onBaseFailure: { events: "none" },
      parts: [{ type: "prepared", index: 0 }],
      policy: {},
    });
    const result: ReturnType<typeof run> = run(context, {
      operands: [operand],
      get parts(): never { throw new Error("No continuation after a refused stance."); },
    });
    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.equal(result.errors.length, 1);
    assert.equal(result.errors[0]!.axis, axis);
    assert.equal(result.warnings?.length ?? 0, operand.type === "glide" ? 1 : 0);
    if (operand.type === "glide") assert.equal(result.warnings![0], prior);
  }
});
