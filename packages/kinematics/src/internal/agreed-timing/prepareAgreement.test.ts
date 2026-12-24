import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanAgreedRole,
  IAutoMovieMotionHumanBinding,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPerformanceCall } from "../performance/IPerformanceCall";
import { prepareComposition } from "../performance/prepareComposition";
import { registerPhaseClock } from "../performance/registerPhaseClock";
import { schedulePerformance } from "../performance/schedulePerformance";
import { prepareAgreement } from "./prepareAgreement";

type Role = IAutoMovieMotionHumanAgreedRole<string, string>;
type Cast = Record<"offer" | "take", Role>;

const clock: ReturnType<typeof registerPhaseClock> = registerPhaseClock({
  register: (definition) => definition.execute,
});

function context(measures: number[]): Context {
  return {
    member: () => undefined, index: () => [], untracked: () => assert.fail(),
    size: () => assert.fail(), digest: (value) => JSON.stringify(value),
    service(name, fn, input) {
      if (name === "motion.time.prepare") measures.push(1);
      return fn(input);
    },
  };
}

const cast: Cast = {
  offer: {
    action: "extend",
    props: {
      phases: [{ name: "reach", length: 0, event: false }, { name: "hold", length: 0 }],
      names: { reach: "silent", hold: ["offered", "touch"], end: "letGo" },
    },
    blocked: { reach: [{ left: 1.5, right: 3 }, { left: 4, right: null }] },
  },
  take: {
    action: "accept",
    props: {
      phases: [
        { name: "reach", length: { type: "parameter", name: "travel" } },
        { name: "hold", length: { type: "parameter", name: "dwell" } },
      ],
      names: { hold: "caught" },
    },
    blocked: { reach: [{ left: 1.5, right: 3 }], hold: [{ left: 1.25, right: 2 }] },
  },
};

function member(
  role: keyof Cast,
  roles: Cast = cast,
  ordinal: number = 0,
  binding?: IAutoMovieMotionHumanBinding<string, string>,
): IPerformanceCall {
  const offer: boolean = role === "offer";
  const performer: string = offer ? "a" : "b";
  const partner: keyof Cast = offer ? "take" : "offer";
  const id: string = roles[role].action;
  return {
    performer, ordinal, index: offer ? 0 : 1,
    action: {
      id: role + ordinal, role, at: ordinal ? undefined : offer ? 2 : 3,
      program: { type: "reference", target: "program", id },
      bindings: [
        { type: "human", name: "actor", performer, binding: {
          partners: [{ role: partner, performer: offer ? "b" : "a", action: partner + ordinal }],
          ...binding,
        } },
        { type: "seconds", name: "travel", value: offer ? 4 : 1 },
      ],
    },
    program: {
      id, outputs: ["play"], children: [[]],
      parameters: [
        { name: "actor", type: "human" },
        { name: "travel", type: "seconds", clock: "duration" },
        { name: "dwell", type: "seconds", clock: "duration", default: 1 },
      ],
      commands: [{ type: "compose", id: "play", input: "actor", law: {
        type: "human", timing: { type: "agreed", act: "exchange", role, roles },
        base: { type: "entered", props: {} }, parts: [], policy: { decisive: "hold" },
      } }],
    },
  };
}

test("asymmetric arrivals clear both shifted gaps and preserve silent and coincident aliases", () => {
  const a: IPerformanceCall = member("offer", cast, 0, { lengths: { hold: 1.5 } });
  const b: IPerformanceCall = member("take");
  for (const calls of [[a, b], [b, a]]) {
    const measures: number[] = [];
    const result: ReturnType<typeof schedulePerformance> =
      schedulePerformance(context(measures), clock, ["a", "b"], calls, []);
    assert.ok(result.success);
    assert.equal(measures.length, 2);
    assert.equal(result.value.actions.length, 2);
    for (const row of result.value.actions) {
      // Arrival at 4 lies in (3.5, 5). The next opening at 5 lies in
      // (4.5, 6). Six is also the offerer's inclusive upper limit.
      assert.ok(nclose(row.decisive!, 6, 0));
      assert.ok(nclose(row.interval.end, 8, 0));
      const aliases: readonly string[] = row.performer === "a" ? ["offered", "touch"] : ["caught"];
      for (const name of aliases)
        assert.ok(nclose(row.events.find((e) => e.name === name)!.filmSecond, 6, 0));
    }
    const offer: Reader.IAction = result.value.actions.find((row) => row.performer === "a")!;
    assert.ok(nclose(offer.instants.find((e) => e.name === "silent")!.filmSecond, 2, 0));
    // The flag silences the phase's own name. Its declared alias is an event.
    assert.ok(nclose(offer.events.find((e) => e.name === "silent")!.filmSecond, 2, 0));
    assert.ok(!offer.events.some((e) => e.name === "reach"));
    assert.ok(nclose(offer.events.find((e) => e.name === "letGo")!.filmSecond, 8, 0));
  }
});

test("repeated exchanges measure each call once and continue from each retained exit", () => {
  const measures: number[] = [];
  const first: IPerformanceCall = member("offer");
  const calls: IPerformanceCall[] = [
    { ...first, action: { ...first.action, until: { type: "share", ratio: 0.5 } } },
    member("offer", cast, 1), member("take"), member("take", cast, 1),
  ];
  const result: ReturnType<typeof schedulePerformance> =
    schedulePerformance(context(measures), clock, ["a", "b"], calls, []);
  assert.ok(result.success);
  assert.equal(measures.length, 4);
  const [cut, offer, take, again] = result.value.actions;
  assert.ok(nclose(cut!.interval.end, 4.5, 0));
  assert.equal(cut!.decisive, null);
  assert.ok(nclose(offer!.entry, 4.5, 0) && nclose(take!.interval.end, 7, 0));
  assert.ok(nclose(again!.entry, 7, 0));
  assert.ok(nclose(offer!.decisive!, 8, 0) && nclose(again!.decisive!, 8, 0));
  assert.ok(nclose(offer!.interval.end, 9, 0) && nclose(again!.interval.end, 9, 0));
});

test("a local composition needs neither a partner entry nor its duration parameters", () => {
  const a: IPerformanceCall = member("offer", cast, 0, { lengths: { hold: 0.5 } });
  const command: typeof a.program.commands[number] = a.program.commands[0]!;
  const input: typeof a.action.bindings[number] = a.action.bindings[0]!;
  assert.ok(command.type === "compose" && input.type === "human");
  const result: ReturnType<typeof prepareComposition> = prepareComposition(context([]), clock, command, input,
    { root: a.program.id, path: ["play"], iterations: [] },
    { start: 2, prior: [], cues: [], parameters: {} });
  assert.ok(result.success && nclose(result.value.clock.seconds, 0.5, 0));
});

test("unresolved or contradictory peer addresses refuse before either clock runs", () => {
  const a: IPerformanceCall = member("offer");
  const b: IPerformanceCall = member("take");
  const command: typeof a.program.commands[number] = a.program.commands[0]!;
  const input: typeof a.action.bindings[number] = a.action.bindings[0]!;
  assert.ok(command.type === "compose" && input.type === "human");
  const missing: IPerformanceCall = member("take", cast, 0, { partners: [] });
  const conflict: IPerformanceCall = member("take", { ...cast, offer: { ...cast.offer, blocked: {} } });
  const ambiguous: IPerformanceCall = { ...b, program: { ...b.program,
    commands: [...b.program.commands, { ...b.program.commands[0]!, id: "again" }],
    outputs: ["play", "again"], children: [[], []] } };
  for (const calls of [[a], [a, b, { ...b }], [a, missing], [a, conflict], [a, ambiguous]]) {
    const measures: number[] = [];
    const agree: ReturnType<typeof prepareAgreement> = prepareAgreement(context(measures), clock, calls,
      () => assert.fail("An unresolved group must not trigger a partner's dependencies."));
    const result: ReturnType<typeof agree> = agree(a, command, input,
      { start: 2, prior: [], cues: [], parameters: {} });
    assert.ok(!result.success && result.errors[0]!.kind === "reference");
    assert.equal(measures.length, 0);
  }
  const measures: number[] = [];
  for (const start of [2, 3]) {
    const agree: ReturnType<typeof prepareAgreement> = prepareAgreement(context(measures), clock, [a, b],
      (call) => call === a ? start : null);
    const result: ReturnType<typeof agree> = agree(a, command, input,
      { start: 2, prior: [], cues: [], parameters: {} });
    assert.ok(!result.success && result.errors[0]!.kind === "reference");
  }
  assert.equal(measures.length, 0);
});

test("the group retains no partial clock after an impossible cap, pin or phase order", () => {
  for (const offer of [
    { ...cast.offer, blocked: { reach: [{ left: 1, right: null }] } },
    { ...cast.offer, blocked: { reach: [{ left: 1, right: 1 }] } },
    { ...cast.offer, props: { phases: [{ name: "reach", length: { type: "at", time: 1 } },
      { name: "hold", length: 1 }] } },
    { ...cast.offer, props: { phases: [{ name: "hold", length: 1 }, { name: "reach", length: 1 }] } },
    { ...cast.offer, props: { phases: [{ name: "reach", length: { type: "parameter", name: "absent" } },
      { name: "hold", length: 1 }] } },
  ] satisfies Role[]) {
    const roles: Cast = { ...cast, offer };
    const result: ReturnType<typeof schedulePerformance> = schedulePerformance(context([]), clock, ["a", "b"],
      [member("offer", roles), member("take", roles)], []);
    assert.ok(!result.success);
    assert.equal(result.value.actions.length, 0);
    assert.equal(result.value.events.length, 0);
  }
});

test("coincident phases separate before a pin and a decimal cap includes its exact authored span", () => {
  const roles: Cast = {
    offer: { action: "extend", props: { phases: [
      { name: "reach", length: 0.1 }, { name: "hold", length: 0.2 },
      { name: "finish", length: { type: "at", time: 3 } },
    ] }, blocked: { hold: [{ left: 0.2, right: null }] } },
    take: { action: "accept", props: { phases: [
      { name: "reach", length: 0.5 }, { name: "hold", length: 0 },
      { name: "finish", length: 0 },
    ] } },
  };
  const result: ReturnType<typeof schedulePerformance> = schedulePerformance(context([]), clock,
    ["a", "b"], [member("offer", roles), member("take", roles)], []);
  assert.ok(result.success);
  for (const row of result.value.actions) {
    assert.ok(nclose(row.decisive!, 3.5, 0));
    assert.ok(nclose(row.instants.find((a) => a.name === "finish")!.filmSecond, 3.7, 0));
    assert.ok(nclose(row.interval.end, 5, 0));
  }
});

test("a later shared opening consumes the wait but preserves the full delay after the cue", () => {
  const roles: Cast = { ...cast, offer: { ...cast.offer, props: { phases: [
    { name: "reach", length: 0 },
    { name: "hold", length: { type: "until", against: { performer: "c", action: "signal" },
      after: { type: "parameter", name: "travel" } } },
  ] } } };
  const signal: IPerformanceCall = {
    performer: "c", index: 2, ordinal: 0,
    action: { id: "signal", program: { type: "reference", target: "program", id: "cue" },
      bindings: [{ type: "human", name: "actor", performer: "c" }] },
    program: {
      id: "cue", parameters: [{ type: "human", name: "actor" }], outputs: ["play"], children: [[]],
      commands: [{ type: "compose", id: "play", input: "actor", law: {
        type: "human", base: { type: "entered", props: {} }, parts: [], policy: { decisive: "end" },
        timing: { type: "sequence", props: { phases: [{ name: "lead", length: 5 }] } },
      } }],
    },
  };
  const measures: number[] = [];
  const result: ReturnType<typeof schedulePerformance> = schedulePerformance(context(measures), clock,
    ["a", "b", "c"], [member("take", roles), member("offer", roles), signal], []);
  assert.ok(result.success);
  assert.equal(measures.length, 3);
  // The cue at 5 precedes the shared opening at 6. The offerer's four
  // seconds of delay therefore end at 10, independent of the caller.
  for (const row of result.value.actions)
    assert.ok(nclose(row.interval.end, row.performer === "c" ? 5 : 10, 0));
});

test("a role that starts on an instant of the shared clock is refused as a cycle between both roles", () => {
  const take: IPerformanceCall = member("take");
  const waiting: IPerformanceCall = { ...take, action: { ...take.action,
    at: { type: "instant", performer: "a", anchor: "offer0", calls: [], iterations: [], name: "hold" } } };
  for (const calls of [[member("offer"), waiting], [waiting, member("offer")]]) {
    const result: ReturnType<typeof schedulePerformance> =
      schedulePerformance(context([]), clock, ["a", "b"], calls, []);
    assert.ok(!result.success && result.value.actions.length === 0);
    assert.ok(result.errors.some((error) => error.kind === "cycle" &&
      error.reason.includes('"offer"') && error.reason.includes('"take"')));
  }
});

test("a wait on the pending partner cannot re-enter and publish a second agreement", () => {
  const roles: Cast = { ...cast, offer: { ...cast.offer, props: { phases: [
    { name: "reach", length: { type: "until", against: { performer: "b", action: "take0" } } },
    { name: "hold", length: 0 },
  ] } } };
  const measures: number[] = [];
  const result: ReturnType<typeof schedulePerformance> = schedulePerformance(context(measures), clock,
    ["a", "b"], [member("offer", roles), member("take", roles)], []);
  assert.ok(!result.success && result.errors.some((error) => error.kind === "cycle"));
  assert.equal(result.value.actions.length, 0);
  assert.equal(measures.length, 2);
});
