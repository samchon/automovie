import type {
  IAutoMovieMotionCall,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionPlan,
  IAutoMovieMotionProgram,
  IAutoMovieMotionScalarTrack,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { motionCompilerEntry } from "../../test/motions/motionCompilerEntry";
import { compileMotionProgram } from "../compileMotionProgram";
import { lowerMotionProgram } from "../lowerMotionProgram";
import { dumpMotionPlan } from "./dumpMotionPlan";
import type { IMotionCounter } from "./IMotionCounter";
import type { IMotionReplay } from "./IMotionReplay";
import type { IMotionTraceEvent } from "./IMotionTraceEvent";
import { recordMotionReplay } from "./recordMotionReplay";
import { replayMotion } from "./replayMotion";

function curves(to: number): IAutoMovieMotionProgram {
  const definition: IAutoMovieMotionDefinition = {
    name: "rise", parameters: [{ type: "seconds", name: "a" }, { type: "seconds", name: "b" }],
    commands: [{
      type: "curve", source: "height", start: "a", end: "b", shape: "linear",
      keys: { type: "scalar", from: 0, to,
        channel: { type: "scalar", name: "height", entity: "stage", unit: "metres" } },
    }, { type: "emit", source: "cue", name: "arrive", instant: "b" }], outputs: [0],
  };
  function call(end: string): IAutoMovieMotionCall {
    return { type: "call", source: end, definition, bindings: [
      { type: "input", source: "start", target: "a" },
      { type: "input", source: end, target: "b" },
    ] };
  }
  return { roots: [{
    name: "pair", parameters: [
      { type: "seconds", name: "start" }, { type: "seconds", name: "early" }, { type: "seconds", name: "late" },
    ], commands: [call("early"), call("late")], outputs: [0, 1],
  }] };
}

const bindings: IMotionReplay["bindings"] = [
  { type: "seconds", name: "start", value: 0 },
  { type: "seconds", name: "early", value: 2 },
  { type: "seconds", name: "late", value: 4 },
];

test("two calls keep work local to the reader's original generation across interleaved seeks", (): void => {
  const counters: IMotionCounter[] = [];
  const compiled: ReturnType<typeof compileMotionProgram> = compileMotionProgram(curves(8),
    (event: IMotionTraceEvent): void => {
      if (event.type === "counter") {
        counters.push(event);
        throw new Error("unavailable diagnostic consumer");
      }
    });
  assert.ok(compiled.success);
  const tracks: IAutoMovieMotionScalarTrack[] = [];
  for (const end of [4, 8]) {
    const bound: ReturnType<IAutoMovieMotionPlan["bind"]> = compiled.value.bind([
      bindings[0]!, bindings[1]!, { type: "seconds", name: "late", value: end },
    ]);
    assert.ok(bound.success);
    for (const output of bound.value) {
      assert.ok(output.type === "track" && output.value.type === "scalar");
      tracks.push(output.value);
    }
  }
  assert.equal(counters.length, 4);
  for (const time of [2, 0, 1, 2])
    for (const i of [3, 1, 0, 2])
      assert.equal(tracks[i]!.at(time), [4, 2, 4, 1][i]! * time);
  for (const generation of [1, 2])
    for (const site of [0, 1]) {
      const local: IMotionCounter[] = counters.filter((event: IMotionCounter): boolean =>
        event.generation === generation && event.execution.path.join(".") === `${site}.0`);
      assert.deepEqual(local.map((event: IMotionCounter): string => event.work),
        ["prepare", "sample", "sample", "sample", "sample"]);
    }
  assert.equal(counters.length, 20);
});

test("a shared child is dumped once and a key edit changes one line", (): void => {
  function dump(to: number): string {
    const lower: ReturnType<typeof lowerMotionProgram> = lowerMotionProgram(curves(to));
    assert.ok(lower.success);
    return dumpMotionPlan(lower.value);
  }
  const text: string = dump(8);
  assert.equal(text, dump(8));
  assert.equal(text.match(/^block#/gm)?.length, 2);
  const changed: string[] = dump(9).split("\n");
  const diff: string[] = text.split("\n").filter((line: string, i: number): boolean => line !== changed[i]);
  assert.equal(diff.length, 1);
  assert.match(diff[0]!, /"height"/);
});

test("replay isolates changed samples from delivery order and retains the prefix on refusal", (): void => {
  function compile(to: number): IAutoMovieMotionPlan {
    const compiled: ReturnType<typeof compileMotionProgram> = compileMotionProgram(curves(to));
    assert.ok(compiled.success);
    return compiled.value;
  }
  const before: IMotionReplay = recordMotionReplay(compile(8), { bindings, subscribed: true, times: [4, 0, 2, 2] });
  assert.equal(before.events.length, 2);
  assert.deepEqual(replayMotion(compile(8), before), []);
  assert.deepEqual(replayMotion(compile(9), before).map((line: string): string => line.split("[")[0]), ["slots"]);
  assert.match(replayMotion(compile(8), { ...before, events: [...before.events].reverse() })[0]!, /^events\[0\]/);
  const refused: IMotionReplay = recordMotionReplay(compile(8), {
    ...before, bindings: [bindings[0]!, bindings[1]!, { type: "seconds", name: "late", value: -1 }],
  });
  assert.equal(refused.events.length, 1);
  assert.equal(refused.refusals.length, 1);
  assert.deepEqual(replayMotion(compile(8), refused), []);
  assert.match(replayMotion(compile(8), { ...refused, refusals: [] })[0]!, /^refusals\[0\]/);
});

test("a shared flight prepares only on misses and replays an instantaneous contact separately", (): void => {
  const counters: IMotionCounter[] = [];
  const compiled: ReturnType<typeof compileMotionProgram> = compileMotionProgram({ roots: [{
    name: "ball", parameters: [{ type: "flightLaunch", name: "serve" }, { type: "flightPlane", name: "court" }],
    commands: [
      { type: "solve", source: "serve", law: { type: "flightLaunch", launch: "serve" } },
      { type: "solve", source: "land", law: { type: "flightImpact", flight: 0, plane: "court" } },
    ], outputs: [0, 1],
  }] }, (event: IMotionTraceEvent): void => {
    if (event.type === "counter") counters.push(event);
  });
  assert.ok(compiled.success);
  const record: IMotionReplay = recordMotionReplay(compiled.value, {
    subscribed: false, times: [2, 1, 0],
    bindings: [
      { type: "flightLaunch", name: "serve", generation: 1, value: {
        origin: { x: 0, y: 1.25, z: 0 }, velocity: { x: 0, y: 0, z: 0 },
        gravity: { x: 0, y: -2, z: 0 }, radius: 0.25, scope: { start: 0, end: 2 },
      } },
      { type: "flightPlane", name: "court", generation: 1, value: {
        id: "court", point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 }, velocity: { x: 0, y: 0, z: 0 },
      } },
    ],
  });
  assert.equal(record.contacts.length, 1);
  assert.match(record.contacts[0]!, /"end":1,.*"start":1}/);
  const warm: ReturnType<IAutoMovieMotionPlan["bind"]> = compiled.value.bind(record.bindings);
  assert.ok(warm.success);
  const flight: (typeof warm.value)[number] = warm.value[0]!;
  assert.ok(flight.type === "flightLaunch" && flight.value.success);
  flight.value.value.at(1);
  assert.deepEqual(counters.map((event: IMotionCounter): string => `${event.generation}:${event.work}`),
    ["1:prepare", "1:prepare", "1:sample", "1:sample", "1:sample", "2:sample"]);
  assert.deepEqual(replayMotion(compiled.value, record), []);
  assert.match(replayMotion(compiled.value, { ...record, contacts: [] })[0]!, /^contacts\[0\]/);
});

test("a standing entry replays both plants and the timed grip without retaining a live context", async (): Promise<void> => {
  const program: IAutoMovieMotionProgram = { roots: [...curves(8).roots, {
    name: "stand", parameters: [{ name: "actor", type: "human" }], outputs: [0],
    commands: [{ type: "compose", input: "actor", source: "hold", law: {
      type: "human", timing: { type: "sequence", props: { phases: [
        { name: "approach", length: 1, fixed: true },
        { name: "grip", length: 2, fixed: true },
        { name: "release", length: 1, fixed: true },
      ] } },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "contact", index: 0 }], policy: {},
    } }],
  }] };
  const plain: ReturnType<typeof compileMotionProgram> = compileMotionProgram(program);
  const counters: IMotionCounter[] = [];
  const traced: ReturnType<typeof compileMotionProgram> = compileMotionProgram(program,
    (event: IMotionTraceEvent): void => { if (event.type === "counter") counters.push(event); });
  assert.ok(plain.success && traced.success);
  const contexts: Map<string, IAutoMovieMotionHumanActionContext> = new Map([["actor", await motionCompilerEntry(7)]]);
  function grip(end: string): IAutoMovieMotionHumanBinding<string, string> {
    return { operands: [{ type: "contact", props: {
      part: "rightHand", kind: "grip", start: "grip", end,
      support: { kind: "person", subject: "partner", type: "region", region: "palmLeft" },
    } }] };
  }
  const record: IMotionReplay = recordMotionReplay(plain.value, {
    bindings, humans: [{ name: "actor", binding: grip("release") }], times: [4, 2, 0, 2, 4], subscribed: true,
  }, contexts);
  assert.equal(record.refusals.length, 0);
  assert.equal(record.contacts.length, 3);
  assert.match(record.contacts[0]!, /"end":4,.*"kind":"plant".*"part":"leftFoot".*"start":0/);
  assert.match(record.contacts[1]!, /"end":4,.*"kind":"plant".*"part":"rightFoot".*"start":0/);
  assert.match(record.contacts[2]!, /"end":3,.*"kind":"grip".*"part":"rightHand".*"start":1/);
  assert.throws((): unknown => replayMotion(plain.value, record), /context for actor/);
  const fresh: Map<string, IAutoMovieMotionHumanActionContext> = new Map([["actor", await motionCompilerEntry(7)]]);
  assert.deepEqual(replayMotion(traced.value, structuredClone(record), fresh), []);
  assert.equal(counters.filter((event: IMotionCounter): boolean => event.work === "prepare").length, 3);
  assert.equal(counters.filter((event: IMotionCounter): boolean => event.work === "sample").length, 10);
  const shifted: string[] = replayMotion(plain.value, {
    ...record, humans: [{ name: "actor", binding: grip("end") }],
  }, fresh);
  assert.equal(shifted.length, 1);
  assert.match(shifted[0]!, /^contacts\[2\]/);
  assert.match(replayMotion(plain.value, {
    ...record, contacts: [...record.contacts].reverse(),
  }, fresh)[0]!, /^contacts\[0\]/);
  let reads: number = 0;
  // Neither is a binding the replay can record: one is live, one holds a context.
  for (const binding of [
    { get lengths(): never { ++reads; throw new Error("live"); } },
    { partners: [{ context: contexts.get("actor")! }] },
  ] as unknown as IAutoMovieMotionHumanBinding<string, string>[]) {
    assert.throws((): unknown => recordMotionReplay(plain.value, {
      ...record, humans: [{ name: "actor", binding }],
    }, contexts), /Motion replay (cannot capture live bindings|requires plain binding data)/);
  }
  assert.equal(reads, 0);
});
