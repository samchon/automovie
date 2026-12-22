import { nclose } from "@automovie/config";
import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionActionCue,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanComposition,
  IAutoMovieMotionHumanInterruptRow as Rule,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareGuide } from "../human-gait/prepareGuide";
import type { IStepInput } from "../human-step-over/IStepInput";
import { planStepOver } from "../human-step-over/planStepOver";
import { prepareStepClock } from "../human-step-over/prepareStepClock";
import type { ITravelPlan } from "../human-travel/ITravelPlan";
import type { IPerformanceCall } from "../performance/IPerformanceCall";
import { placeAction } from "../performance/placeAction";
import { registerPhaseClock } from "../performance/registerPhaseClock";
import { schedulePerformance } from "../performance/schedulePerformance";
import { standWalker } from "../test/human-travel/standWalker";

type Policy = IAutoMovieMotionHumanComposition<string, string>["policy"];
type Until = NonNullable<IPerformanceCall["action"]["until"]>;
type Schedule = ReturnType<typeof schedulePerformance>;

const clock: ReturnType<typeof registerPhaseClock> = registerPhaseClock({
  register: (definition) => definition.execute,
});
/** A cut that leaves the seconds in which the movement dies away to the other rule. */
const silent: Rule = { kind: "inertialize", window: { start: 0, end: 1 }, entry: 0 };
const anytime: Rule = { ...silent, blend: 0.25 };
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

function context(measures: string[] = []): Context {
  return {
    member: () => undefined, index: () => [], untracked: () => assert.fail(),
    size: () => assert.fail(), digest: (value) => JSON.stringify(value),
    service(name, fn, input) {
      if (name === "motion.time.prepare") measures.push(name);
      return fn(input);
    },
  };
}

function schedule(calls: readonly IPerformanceCall[], measures: string[] = []): Schedule {
  return schedulePerformance(context(measures), clock, ["a"], calls, []);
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

test("the seconds and the kept parts that either rule states reach the interrupted action", () => {
  const cut = (exit: Rule, enter: Rule, until: Until = contact): Schedule =>
    schedule([crossing(until, { interrupts: { any: [exit] } }), play("next", "stand", { accepts: { any: [enter] } })]);
  const carry = (...rules: Parameters<typeof cut>): IHumanAction["carry"] => {
    const result: Schedule = cut(...rules);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    assert.equal(result.value.humans![1]!.carry, undefined);
    return result.value.humans![0]!.carry;
  };
  assert.deepEqual(carry(anytime, silent), { seconds: 0.25, keep: [] });
  assert.deepEqual(carry({ ...silent, keep: ["grip"] }, { ...anytime, keep: ["guard", "grip"] }),
    { seconds: 0.25, keep: ["grip", "guard"] });
  // Zero seconds are an order for a dead stop. Without any, the movement would stop dead and nobody would say so.
  assert.equal(carry({ ...silent, blend: 0 }, silent), undefined);
  for (const kind of ["inertialize", "phase"] as const)
    refused(cut({ ...silent, kind }, { ...silent, kind }), "interruptedBy", "parameter");
  // At the end of the source nothing of its movement is left to die away.
  assert.equal(carry(silent, silent, { type: "share", ratio: 1 }), undefined);
  // Neither does any of it go on beneath a redirected one.
  const redirect: Rule = { ...silent, kind: "redirect" };
  assert.equal(carry(redirect, redirect, { type: "share", ratio: 1 }), undefined);
  // Before that the rest of it goes on, and a cycle that is entered at its opening enters like any other.
  assert.deepEqual(carry(redirect, { ...redirect, keep: ["guard"] }), { seconds: null, keep: ["guard"] });
  const phase: Rule = { ...silent, kind: "phase" };
  assert.deepEqual(carry({ ...phase, blend: 0.25 }, phase), { seconds: 0.25, keep: [] });
  refused(schedule([crossing(contact, { interrupts: { any: [{ ...anytime, blend: -1 }] } }), play("next", "stand", {})]),
    "interruptedBy", "range");
});

test("placement identity precedes playing name and an absent cue never reaches policy admission", () => {
  const next: IPerformanceCall = play("next", "stand", {});
  refused(schedule([crossing(contact), play("other", "stand", {}), next]), "interruptedBy", "reference");
  refused(schedule([crossing(contact)]), "interruptedBy", "reference");
  refused(schedule([crossing({ ...contact, name: "absent" }), next]), "until", "reference");
  refused(schedule([crossing({ ...contact, offset: 3 }), next]), "until", "timing");
});

test("the bound successor branch supplies entry consent without placing the other branch", () => {
  const next: IPerformanceCall = play("next", "answer", { accepts: { stepOver: [landing] } });
  const other: IPerformanceCall = play("other", "wait", { accepts: {} });
  function choose(value: string): IPerformanceCall {
    return { ...next, action: { ...next.action, program: { type: "reference", target: "program", id: "response" }, bindings: [
      { type: "human", name: "person", performer: "a" }, { type: "selector", name: "reply", value },
    ] }, program: {
      id: "response", outputs: ["choose"], children: [[other.program, next.program]],
      parameters: [{ type: "human", name: "person" }, { type: "selector", name: "reply" }],
      commands: [{
        type: "choice", id: "choose", selector: "reply", labels: ["wait", "answer"],
        cases: ["wait", "answer"].map((label) => ({ label, call: {
          type: "call" as const, definition: { type: "reference" as const, target: "program" as const, id: label },
          bindings: [{ type: "input" as const, source: "person", target: "actor" }],
        } })),
      }],
    } };
  }
  const source: IPerformanceCall = crossing(contact, {});
  const measures: string[] = [];
  assert.ok(schedule([source, choose("answer")], measures).success);
  assert.equal(measures.length, 2);
  refused(schedule([source, choose("wait")]), "interruptedBy", "constraint");
});

test("the next base action can start at the retained anchor but cannot leave a gap", () => {
  const source: IPerformanceCall = crossing(contact);
  const next: IPerformanceCall = play("next", "stand", {});
  const layer: IPerformanceCall = play("watch", "look", {});
  const overlay: IPerformanceCall = { ...layer, action: {
    ...layer.action, overlay: "cross", until: { type: "share", ratio: 0.25 },
  } };
  const joined: Schedule = schedule([source, overlay, { ...next, ordinal: 2, action: { ...next.action, at: contact } }]);
  if (!joined.success) assert.fail(JSON.stringify(joined.errors));
  assert.ok(nclose(joined.value.actions[2]!.entry, 5, 0));
  const late: Schedule = schedule([source, { ...next, action: { ...next.action, at: 6 } }]);
  if (late.success) assert.fail("A later onset left a gap at the cut.");
  assert.equal(late.errors[0]!.kind, "timing");
  assert.deepEqual(late.errors[0]!.segments, ["performers", 0, "actions", 1, "at"]);
});

test("a following walk starts at the translated stance only after the trailing foot lands", () => {
  const entry: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const ledge: Frame = { position: { x: 0, y: 0.1, z: 0.25 }, rotation: { x: 0, y: 1, z: 0, w: 0 } };
  const part: IStepInput["part"] = { type: "stepOver", props: {
    obstacle: "box", advance: 0.5, times: {
      leadToeOff: "off", leadContact: "down", trailToeOff: "lift", trailContact: "land",
    },
  } };
  const step: ReturnType<typeof prepareStepClock> = prepareStepClock({
    part, entry, needsTiming: false, edge: ledge, top: { ...ledge, position: { ...ledge.position, z: 0.3 } },
    measure: { footLength: 0.25, heel: 0.06, hipHeight: 0.9 },
  });
  if (!step.success) assert.fail(JSON.stringify(step.errors));
  const crossed: ReturnType<typeof planStepOver> = planStepOver({ clock: step.value, stance: standWalker(entry), seconds: 5,
    instants: ["start", "off", "down", "lift", "land", "end"].map((name, filmSecond) => ({ name, filmSecond })) });
  if (!crossed.success) assert.fail(JSON.stringify(crossed.errors));
  const travel: ITravelPlan = crossed.value;
  const next: IPerformanceCall = play("next", "walk", {}, { operands: {
    route: { type: "travel", props: {
      start: "start", end: "end", gait: {}, arrivalFacing: "path",
      steps: { lead: "left", length: 0.25, period: 0.5, swing: 0.75, lift: 0.04 },
      target: { type: "world", transform: { ...entry, position: { x: 0, y: 0, z: 1 } } },
    } },
  } });
  const walk: IPerformanceCall = { ...next, stance: (_, root) => standWalker(root), entry: () => assert.fail("The initial spawn is no longer current."),
    program: { ...next.program, commands: [{
      type: "compose", id: "play", input: "actor", law: {
        type: "human", parts: [], policy: {},
        base: { type: "input", name: "route", operation: "travel" },
        timing: { type: "sequence", props: { phases: [{ name: "walk", length: 1.5 }] } },
      },
    }] },
  };
  for (const stop of [6, 7, 8]) {
    const prior: Reader.IAction = {
      performer: "a", action: "cross", program: "stepOver", role: null, overlay: null, entry: 3,
      occurrence: { root: "stepOver", path: ["play"], iterations: [] }, interval: { start: 3, end: stop },
      entryBase: "standing", exitBase: "standing", defaults: [], variations: [], requested: undefined,
      decisive: stop < 7 ? null : 7, events: [], instants: ["start", "off", "down", "lift", "land", "end"]
        .map((name, i) => ({ name, filmSecond: 3 + i })),
    };
    const humans: IHumanAction[] = [{ row: prior, parts: [part], step: step.value, travel, travelOffset: 0 }];
    const result: ReturnType<typeof placeAction> = placeAction(context(), clock, walk, stop,
      { actions: [prior], cues: [], interactions: [] }, [], [], humans, () => assert.fail("No role shares this clock."));
    if (stop < 7) {
      if (result.success) assert.fail("A foot was still in flight.");
      assert.equal(result.errors[0]!.kind, "reference");
    } else {
      if (!result.success) assert.fail(JSON.stringify(result.errors));
      // The mass still comes to rest over the feet after the landing.
      const { z } = prepareGuide(travel.plans[0]!.plan.guide)(stop - 3).position;
      assert.ok(nclose(humans[1]!.travel!.entry.position.z, z, 1e-12));
      if (stop === 8) assert.ok(nclose(z, 0.5, 1e-9));
      assert.equal(humans[1]!.travel!.footfalls.length, 3);
    }
  }
});

test("a separate landing takes the immediately preceding flight's descending velocity", () => {
  const take: IPerformanceCall = play("cross", "jump", {}, { operands: {
    arc: { type: "flight", props: { start: "start", end: "end", launch: { type: "course", duration: 1 } } },
  } });
  const next: IPerformanceCall = play("next", "land", {}, { operands: {
    landing: { type: "flightLand", props: { time: "touch", end: "end" } },
  } });
  const flight: IPerformanceCall = {
    ...take, entry: () => ({ position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }),
    program: { ...take.program, commands: [{
      type: "compose", id: "play", input: "actor", law: {
        type: "human", parts: [], policy: {},
        base: { type: "input", name: "arc", operation: "flight" },
        timing: { type: "sequence", props: { phases: [{ name: "up", length: 1 }] } },
      },
    }] },
  };
  const land: IPerformanceCall = {
    ...next, program: { ...next.program, commands: [{
      type: "compose", id: "play", input: "actor", law: {
        type: "human", base: { type: "entered", props: { require: { base: "airborne" } } }, policy: {},
        parts: [{ type: "input", name: "landing", operation: "flightLand", over: ["base"] }],
        timing: { type: "sequence", props: { phases: [{ name: "touch", length: 0.5 }] } },
      },
    }] },
  };
  const joined: Schedule = schedule([flight, land]);
  if (!joined.success) assert.fail(JSON.stringify(joined.errors));
  assert.equal(joined.value.actions[0]!.exitBase, "airborne");
  assert.equal(joined.value.actions[1]!.entryBase, "airborne");
  assert.equal(joined.value.actions[1]!.exitBase, "standing");
  // Equal heights and one second in flight imply half a second of descent.
  assert.ok(nclose(joined.value.humans![1]!.aerial!.impact.y, -Gravity.STANDARD / 2, 0));
  const late: Schedule = schedule([flight, { ...land, action: { ...land.action, at: 2 } }]);
  assert.ok(!late.success && late.errors.some((e) => e.kind === "reference"));
  const early: Schedule = schedule([{ ...flight, action: {
    ...flight.action, until: { type: "share", ratio: 0.5 },
  } }, land]);
  assert.ok(!early.success && early.errors.some((e) => e.kind === "reference"));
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
