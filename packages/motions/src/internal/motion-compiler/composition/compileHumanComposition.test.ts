import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanComposition,
  IAutoMovieMotionHumanPartHandSequence,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionCompiler } from "../../../index";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { prepareEnteredBase } from "./prepareEnteredBase";
import { evaluatorPrepareRead } from "../../evaluator/evaluatorPrepareRead";
import { prepareHumanHandSequence } from "../../gesture-vocabulary/phrases/prepareHumanHandSequence";
import { PLANNED_EVENTS_ON_REFUSAL } from "../../part-composition/PLANNED_EVENTS_ON_REFUSAL";
import { prepareHumanAuthoringResult } from "../../part-composition/prepareHumanAuthoringResult";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { SIGNS } from "../../play/SIGNS";
import { motionCompilerEntry } from "../../test/motions/motionCompilerEntry";
import { requireMotionValue } from "../../test/motions/requireMotionValue";

test("snapshots the declared program and rebinds overrides, prepared outcomes and policy per attempt", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await fixture();
  const phase: IAutoMovieMotionHumanPhases.IPhase<"hold"> = {
    name: "hold", length: 1, fixed: true,
  };
  const cuts: IAutoMovieMotionHumanPreparedCuts = {
    any: [{ kind: "inertialize", entry: 0, window: { start: 0, end: 1 } }],
  };
  Object.setPrototypeOf(cuts, null);
  Object.defineProperty(cuts, "__proto__", { value: cuts.any, enumerable: true });
  const definition: IAutoMovieMotionHumanComposition<"hold"> = {
    type: "human",
    timing: { type: "sequence", props: { phases: [phase] } },
    base: { type: "prepared", index: 0 },
    parts: [
      { type: "prepared", index: 1 },
      { type: "slot", slot: 1 },
      { type: "claim", props: {
        entity: "bench", site: "left", role: "seat", start: "hold", end: "after",
      } },
    ],
    policy: { family: "rest", interrupts: cuts, accepts: cuts },
  };
  const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human(definition);
  phase.length = -3;
  definition.policy.family = "changed";
  Reflect.set(cuts.any![0]!, "entry", 7);
  const event: IAutoMovieMotionEvent = { name: "contact", time: 0.25 };
  let reads: number = 0;
  const parts: IAutoMovieMotionHumanPreparedPart[] = [
    prepareHumanPart({}),
    prepareHumanPart({ events: [event] }),
  ];
  const first: IAutoMovieMotionHumanPrepared = requireMotionValue(prepare(context, {
    get parts(): readonly IAutoMovieMotionHumanPreparedPart[] {
      ++reads;
      return parts;
    },
    lengths: { hold: 2 },
  }));
  assert.equal(reads, 2);
  assert.equal(first.family, "rest");
  assert.equal(first.end, 2);
  assert.equal(first.claims[0]?.end, Infinity);
  assert.deepEqual(
    first.events.map((item: IAutoMovieMotionEvent): readonly [string, number] => [
      item.name,
      item.time,
    ]),
    [["hold", 0], ["contact", 0.25]],
  );
  assert.equal(first.events.at(-1), event);
  assert.equal(Object.getPrototypeOf(first.interrupts), null);
  assert.equal(first.interrupts, first.accepts);
  assert.equal(Object.getOwnPropertyDescriptor(first.interrupts, "__proto__")!.value, first.interrupts.any);
  assert.equal(first.interrupts.any![0]!.entry, 0);
  Reflect.set(first.interrupts.any![0]!, "entry", 9);
  parts[1] = prepareHumanPart({});
  const second: IAutoMovieMotionHumanPrepared = requireMotionValue(prepare(context, { parts }));
  assert.equal(second.end, 1);
  assert.ok(!second.events.includes(event));
  assert.notEqual(second.interrupts, first.interrupts);
  assert.equal(second.interrupts.any![0]!.entry, 0);
  const live: IAutoMovieMotionHumanPrepared = requireMotionValue(prepare(context, {
    parts, interrupts: cuts, accepts: cuts,
  }));
  assert.equal(live.interrupts, cuts);
  assert.equal(live.accepts, cuts);
});

test("the public human compiler refuses declaration accessors without running them", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await fixture();
  const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human<"hold">({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "entered", props: {} },
    parts: [],
    policy: {
      get family(): never {
        throw new Error("Declaration admission cannot call an author.");
      },
    },
  });
  const outcome: ReturnType<typeof prepare> = prepare(context, {
    get clocks(): never {
      throw new Error("A malformed declaration cannot demand its live clock.");
    },
  });
  assert.ok(!outcome.success);
  assert.deepEqual(outcome.errors.map(({ axis }: IAutoMovieMotionError): string => axis), ["policy.family"]);
});

test("an invalid forward slot refuses before the clock and a timing refusal skips every part", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await fixture();
  const program: IAutoMovieMotionHumanComposition<"hold"> = {
    type: "human",
    timing: { type: "sequence", props: { phases: [{ name: "hold", length: -1 }] } },
    base: { type: "prepared", index: 0 },
    parts: [{ type: "slot", slot: 1 }],
    policy: {},
  };
  const invalid: IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > = AutoMovieMotionCompiler.human(program)(context, {
    get lengths(): never {
      throw new Error("Invalid structure precedes the timing request.");
    },
  });
  assert.ok(!invalid.success);
  assert.equal(invalid.errors[0]?.axis, "parts[0].slot");
  const timing: IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > = AutoMovieMotionCompiler.human({ ...program, parts: [] })(context, {
    get parts(): never {
      throw new Error("The first part is unreachable.");
    },
  });
  assert.ok(!timing.success);
  assert.equal(timing.errors[0]?.axis, "phases[0].length");
  assert.equal(timing.value, null);
});

test("a missing bound clock stops the attempt and missing parts keep the prefix and exact alignment events", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await fixture();
  const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human<"hold">({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "prepared", index: 0 },
    parts: [{ type: "prepared", index: 1 }, { type: "prepared", index: 2 }],
    policy: { decisive: "arrival" },
  });
  const missing: ReturnType<typeof prepare> = prepare(context);
  assert.ok(!missing.success);
  assert.equal(missing.errors[0]?.axis, "clocks[0]");
  const planned: IAutoMovieMotionEvent[] = [{ name: "arrival", time: 1 }];
  const played: IAutoMovieMotionEvent = { name: "start", time: 0 };
  const phases: IAutoMovieMotionHumanPhases<"start" | "hold" | "end"> =
    requireMotionValue(prepareAuthoredHumanPhaseSequenceResult<"hold">(context, {
      phases: [{ name: "hold", length: 1, fixed: true }],
    }));
  const result: ReturnType<typeof prepare> = prepare(context, {
    clocks: [{ ...phases, events: (): IAutoMovieMotionEvent[] => planned }],
    parts: [prepareHumanPart({ events: [played] })],
    get interrupts(): never {
      throw new Error("A partial result never consumes the authored cuts.");
    },
  });
  assert.ok(!result.success && result.value !== null);
  assert.deepEqual(result.errors.map(({ axis }: IAutoMovieMotionError): string => axis), ["parts[1]", "parts[2]"]);
  assert.equal(result.value.events[0], played);
  assert.equal(result.value.decisive, undefined);
  assert.ok(PLANNED_EVENTS_ON_REFUSAL in result.value);
  assert.equal(result.value[PLANNED_EVENTS_ON_REFUSAL], planned);
});

test("a reached binding throw suppresses all later producers", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await fixture();
  const failure: Error = new Error("The base is unavailable.");
  let reads: number = 0;
  const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human<"hold">({
    type: "human",
    timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1 }] } },
    base: { type: "prepared", index: 0 },
    parts: [{ type: "prepared", index: 1 }],
    policy: {},
  });
  assert.throws((): ReturnType<typeof prepare> => prepare(context, {
    get parts(): readonly IAutoMovieMotionHumanAuthoring.IPartOutcome[] {
      ++reads;
      throw failure;
    },
  }), (error: unknown): boolean => error === failure);
  assert.equal(reads, 1);
});

test("reports independent clock and operand defects together before binding live inputs", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await fixture();
  const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<string, string>> = AutoMovieMotionCompiler.human<string, string>({
    type: "human",
    timing: {
      type: "sequence",
      props: {
        phases: [
          { name: "hold", length: 1 },
          { name: "hold", length: 2 },
          { name: "end", length: 1 },
        ],
        names: { hold: "start", absent: "named" },
      },
    },
    base: { type: "slot", slot: 0 },
    parts: [
      { type: "prepared", index: -1 },
      { type: "add", props: { start: "named", end: "missing", angles: {} } },
      { type: "slot", slot: 3 },
      { type: "input", operation: "add", index: -1, over: [-1, 0, 4] },
      { type: "handSequence", props: {
        side: "left",
        keys: [{ time: "unknown", digits: SIGNS.paper }],
        start: "absentStart",
        back: "absentBack",
      } },
    ],
    policy: {},
  });
  const result: ReturnType<typeof prepare> = prepare(context, {
    get lengths(): never {
      throw new Error("No timing request is allowed.");
    },
    get parts(): never {
      throw new Error("No part binding is allowed.");
    },
  });
  assert.ok(!result.success);
  assert.equal(result.value, null);
  assert.deepEqual(result.errors.map(({ axis }: IAutoMovieMotionError): string => axis), [
    "timing.props.phases[1].name",
    "timing.props.phases[2].name",
    "timing.props.names.hold",
    "timing.props.names.absent",
    "base.slot",
    "parts[0].index",
    "parts[1].props.end",
    "parts[2].slot",
    "parts[3].index",
    "parts[3].over[0]",
    "parts[3].over[2]",
    "parts[4].props.keys[0].time",
    "parts[4].props.start",
    "parts[4].props.back",
  ]);
});

test("a refused add still requests later outcomes, retaining findings without reading their values", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await fixture();
  const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human<"hold">({
    type: "human",
    timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1, fixed: true }] } },
    base: { type: "entered", props: {} },
    parts: [
      { type: "add", props: { start: "end", end: "hold", angles: {} } },
      { type: "prepared", index: 0 },
    ],
    policy: {},
  });
  const missing: ReturnType<typeof prepare> = prepare(context);
  assert.ok(!missing.success && missing.value !== null);
  assert.equal(missing.errors.at(-1)?.axis, "parts[0]");
  const last: IAutoMovieMotionError = missing.errors.at(-1)!;
  const result: ReturnType<typeof prepare> = prepare(context, {
    get interrupts(): never {
      throw new Error("The refused pose has no authorized cuts.");
    },
    parts: [{
      success: false,
      errors: [last],
      get value(): never {
        throw new Error("A refused pose already closed the prefix.");
      },
    }],
  });
  assert.ok(!result.success && result.value !== null);
  assert.equal(result.errors.at(-1), last);
  assert.ok(result.errors.length > 1);
});

test("a declared or bound digit sequence matches the native hand at every sampled instant", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await fixture();
  type Instant = "start" | "fist" | "show" | "end";
  const hand: IAutoMovieMotionHumanPartHandSequence<Instant> = {
    type: "handSequence",
    props: {
      side: "left",
      keys: [
        { time: "fist", digits: SIGNS.rock, stop: true },
        { time: "show", digits: SIGNS.scissors, event: "reveal" },
      ],
      back: "end",
    },
  };
  const timing: IAutoMovieMotionHumanPhases.ISequence<"fist" | "show"> = {
    phases: [{ name: "fist", length: 0.5, fixed: true }, { name: "show", length: 0.5, fixed: true }],
  };
  const phases: IAutoMovieMotionHumanPhases<Instant> = requireMotionValue(prepareAuthoredHumanPhaseSequenceResult(context, timing));
  const direct: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareHumanAuthoringResult(context, {
    phases,
    base: prepareEnteredBase(context, { phases }),
    parts: [prepareHumanHandSequence(context, { ...hand.props, phases })],
  }));
  const reference: ReturnType<typeof evaluatorPrepareRead> = evaluatorPrepareRead(context.body, direct);
  for (const part of [hand, { type: "input", operation: "handSequence", index: 0 }] as const) {
    const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<"fist" | "show">> = AutoMovieMotionCompiler.human<"fist" | "show">({
      type: "human",
      timing: { type: "sequence", props: timing },
      base: { type: "entered", props: {} },
      parts: [part],
      policy: {},
    });
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(prepare(context, { operands: [hand] }));
    assert.deepEqual(plan.events, direct.events);
    assert.deepEqual(plan.contacts, direct.contacts);
    const read: ReturnType<typeof evaluatorPrepareRead> = evaluatorPrepareRead(context.body, plan);
    for (const time of [0.5, 0, 0.25, 1, 0.75, 0.5])
      assert.deepEqual(read(time, []).joints, reference(time, []).joints);
  }
});

test("unbound and mismatched operands preserve the prefix without reading incompatible arguments", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await fixture();
  const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<"hold">> = AutoMovieMotionCompiler.human<"hold">({
    type: "human",
    timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1 }] } },
    base: { type: "entered", props: {} },
    parts: [
      { type: "input", operation: "handSequence", index: 0 },
      { type: "input", operation: "add", index: 1 },
    ],
    policy: {},
  });
  const result: ReturnType<typeof prepare> = prepare(context, {
    operands: [{
      type: "add",
      get props(): never {
        throw new Error("No hand sequence consumes these joint angles.");
      },
    }],
  });
  assert.ok(!result.success && result.value !== null);
  assert.deepEqual(result.errors.map(({ axis }: IAutoMovieMotionError): string => axis), ["operands[0]", "operands[1]"]);
});

async function fixture(): Promise<IAutoMovieMotionHumanActionContext> {
  return motionCompilerEntry(8);
}
