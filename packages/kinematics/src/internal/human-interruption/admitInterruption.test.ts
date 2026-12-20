import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionActionCue,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanComposition,
  IAutoMovieMotionHumanInterruptRow as Rule,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPerformanceCall } from "../performance/IPerformanceCall";
import { registerPhaseClock } from "../performance/registerPhaseClock";
import { schedulePerformance } from "../performance/schedulePerformance";

type Policy = IAutoMovieMotionHumanComposition<string, string>["policy"];
type Until = NonNullable<IPerformanceCall["action"]["until"]>;
type Schedule = ReturnType<typeof schedulePerformance>;

const clock: ReturnType<typeof registerPhaseClock> = registerPhaseClock({
  register: (definition) => definition.execute,
});
const anytime: Rule = { kind: "inertialize", window: { start: 0, end: 1 }, entry: 0 };
const landing: Rule = { ...anytime, window: { start: "trailContact", end: 1 } };
const contact: IAutoMovieMotionActionCue = {
  type: "instant", performer: "a", anchor: "cross", calls: [], iterations: [], name: "trailContact",
};

function play(
  id: string,
  name: string,
  policy: Policy,
  binding?: IAutoMovieMotionHumanBinding<string, string>,
): IPerformanceCall {
  return {
    performer: "a", index: 0, ordinal: id === "cross" ? 0 : 1,
    action: {
      id, program: { type: "reference", target: "program", id: name },
      bindings: [{ type: "human", name: "actor", performer: "a", binding }],
    },
    program: {
      id: name, parameters: [{ name: "actor", type: "human" }], outputs: ["play"], children: [[]],
      commands: [{ type: "compose", id: "play", input: "actor", law: {
        type: "human", base: { type: "entered", props: {} }, parts: [], policy,
        timing: { type: "sequence", props: {
          phases: [
            { name: "prepare", length: 1 }, { name: "trailToeOff", length: 1 },
            { name: "trailContact", length: 1 }, { name: "recover", length: 1 },
          ],
          names: { trailContact: "land" },
        } },
      } }],
    },
  };
}

function crossing(until: Until, policy: Policy = { interrupts: { stand: [landing], walk: [landing] } },
  binding?: IAutoMovieMotionHumanBinding<string, string>): IPerformanceCall {
  const call: IPerformanceCall = play("cross", "stepOver", { decisive: "trailContact", ...policy }, binding);
  return { ...call, action: { ...call.action, at: 3, until, interruptedBy: { performer: "a", action: "next" } } };
}

function schedule(calls: readonly IPerformanceCall[], measures: string[] = []): Schedule {
  const context: Context = {
    member: () => undefined, index: () => [], untracked: () => assert.fail(),
    size: () => assert.fail(), digest: (value) => JSON.stringify(value),
    service(name, fn, input) {
      if (name === "motion.time.prepare") measures.push(name);
      return fn(input);
    },
  };
  return schedulePerformance(context, clock, ["a"], calls, []);
}

function refused(result: Schedule, field: string, kind: string): void {
  if (result.success) assert.fail("Expected refusal of " + field);
  const finding = result.errors.find((error) => error.segments.includes(field));
  assert.ok(finding, JSON.stringify(result.errors));
  assert.equal(finding.kind, kind);
  assert.deepEqual(finding.segments, ["performers", 0, "actions", 0, field]);
}

for (const name of ["stand", "walk"]) {
  const next: IPerformanceCall = play("next", name, {});
  test(`the trailing foot must land before entry to ${name}`, () => {
    const early: Schedule = schedule([crossing({ ...contact, name: "trailToeOff" }), next]);
    refused(early, "interruptedBy", "timing");
    if (!early.success) assert.match(early.errors[0]!.expected, /\[5, 7\]/);
    const measures: string[] = [];
    const result: Schedule = schedule([crossing(contact), next], measures);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    assert.equal(measures.length, 2);
    const [source, target] = result.value.actions;
    assert.ok(source && target);
    assert.ok(nclose(target.entry, 5, 0) && nclose(source.interval.end, 5, 0));
    assert.ok(nclose(source.decisive!, 5, 0));
    assert.deepEqual(source.instants.filter((a) => a.filmSecond === 5).map((a) => a.name),
      ["trailContact", "land", "end"]);
    assert.ok(source.events.every((event) => event.filmSecond < 5));
    assert.ok(!source.instants.some((a) => a.name === "recover"));
    const original: Reader.IAction = result.value.humans![0]!.row;
    assert.ok(nclose(original.instants.find((a) => a.name === "end")!.filmSecond, 7, 0));
  });
}

test("the original source duration governs both inclusive shares and named upper bounds", () => {
  const next: IPerformanceCall = play("next", "stand", {});
  const middle: Rule = { ...anytime, window: { start: 0.5, end: "recover" } };
  for (const [ratio, expected] of [[0, 3], [0.5, 5], [0.75, 6], [1, 7]] as const) {
    const source: IPerformanceCall = crossing({ type: "share", ratio }, { interrupts: { stand: [anytime] } });
    const result: Schedule = schedule([source, next]);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    assert.ok(nclose(result.value.actions[1]!.entry, expected, 0));
    const restricted: Schedule = schedule([crossing({ type: "share", ratio },
      { interrupts: { stand: [middle] } }), next]);
    if (ratio === 0 || ratio === 1) refused(restricted, "interruptedBy", "timing");
    else assert.ok(restricted.success);
  }
  refused(schedule([crossing({ ...contact, offset: -1 }, { interrupts: { stand: [middle] } }), next]),
    "interruptedBy", "timing");
});

test("live family and cut bindings override declarations and exact names override broader permissions", () => {
  const next: IPerformanceCall = play("next", "salute", { accepts: {} },
    { family: "gesture", accepts: { footwork: [landing] } });
  const source: IPerformanceCall = crossing(contact, { interrupts: { salute: [] } },
    { family: "footwork", interrupts: { next: [], gesture: [anytime] } });
  assert.ok(schedule([source, next]).success);
  const exact: IPerformanceCall = crossing(contact, {}, {
    family: "footwork", interrupts: { salute: [], gesture: [anytime], any: [anytime] },
  });
  refused(schedule([exact, next]), "interruptedBy", "timing");
  refused(schedule([source, play("next", "salute", {
    family: "gesture", accepts: { stepOver: [], footwork: [anytime], any: [anytime] },
  })]), "interruptedBy", "timing");
});

test("incoming consent can authorize an unlisted exit but cannot override a selected window", () => {
  const next: IPerformanceCall = play("next", "catchObject", { accepts: { stepOver: [landing] } });
  assert.ok(schedule([crossing(contact, {}), next]).success);
  refused(schedule([crossing({ ...contact, name: "trailToeOff" }, {}), next]), "interruptedBy", "timing");
  refused(schedule([crossing(contact, { interrupts: { any: [anytime] } }),
    play("next", "catchObject", { accepts: { look: [anytime] } })]), "interruptedBy", "constraint");
  refused(schedule([crossing(contact, {}), play("next", "stand", {})]), "interruptedBy", "constraint");
  refused(schedule([crossing(contact, { interrupts: { catchObject: [
    { ...anytime, window: { start: "missing", end: 1 } },
  ] } }), next]), "interruptedBy", "reference");
});

test("both tables must agree on the transition and target entry at the selected time", () => {
  for (const rule of [{ ...anytime, kind: "redirect" }, { ...anytime, entry: 0.5 }] as const)
    refused(schedule([crossing(contact), play("next", "stand", { accepts: { any: [rule] } })]),
      "interruptedBy", "constraint");
  const next: IPerformanceCall = play("next", "stand", { accepts: { any: [{ ...anytime, entry: "start" }] } });
  assert.ok(schedule([crossing(contact), next]).success);
});

test("placement identity precedes playing name and an absent cue never reaches policy admission", () => {
  const next: IPerformanceCall = play("next", "stand", {});
  refused(schedule([crossing(contact), play("other", "stand", {}), next]), "interruptedBy", "reference");
  refused(schedule([crossing(contact)]), "interruptedBy", "reference");
  refused(schedule([crossing({ ...contact, name: "absent" }), next]), "until", "reference");
  refused(schedule([crossing({ ...contact, offset: 3 }), next]), "until", "timing");
});

test("an explicit repeat seam selects the ending or opening occurrence and keeps its ordinals", () => {
  const next: IPerformanceCall = play("next", "stand", {});
  function repeat(name: string, index: number, rule: Rule): IPerformanceCall {
    const source: IPerformanceCall = crossing({ ...contact, calls: ["pass"], iterations: [index], name },
      { interrupts: { stand: [rule] } });
    return { ...source, program: {
      ...source.program, children: [[source.program]], outputs: ["pass"],
      commands: [{ type: "repeat", id: "pass", count: { type: "value", value: 3 }, body: {
        type: "call", definition: { type: "reference", target: "program", id: "stepOver" },
        bindings: [{ type: "input", source: "actor", target: "actor" }],
      } }],
    } };
  }
  const end: Schedule = schedule([repeat("end", 0, landing), next]);
  if (!end.success) assert.fail(JSON.stringify(end.errors));
  assert.deepEqual(end.value.actions.map((row) => row.occurrence.iterations), [[0], []]);
  const open: Schedule = schedule([repeat("start", 1, anytime), next]);
  if (!open.success) assert.fail(JSON.stringify(open.errors));
  assert.deepEqual(open.value.actions.map((row) => row.occurrence.iterations), [[0], [1], []]);
  assert.ok(nclose(open.value.actions[2]!.entry, 7, 0));
  const early: Schedule = schedule([repeat("start", 1, landing), next]);
  refused(early, "interruptedBy", "timing");
  if (!early.success) assert.deepEqual(early.errors[0]!.via?.map((hop) => hop.iteration), [1]);
  refused(schedule([repeat("end", 3, anytime), next]), "until", "reference");
});
