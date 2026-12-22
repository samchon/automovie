import { nclose } from "@automovie/config";
import { AutoMovieGeometryTransform as Transform } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBinding as Binding,
  IAutoMovieMotionHumanPartTravel,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPerformanceCall } from "./IPerformanceCall";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import { measureAimedSites } from "./measureAimedSites";
import { prepareBarRig } from "./prepareBarRig";
import { prepareComposition } from "./prepareComposition";
import { preparePropSites } from "./preparePropSites";
import { prepareSubject } from "./prepareSubject";
import { registerPhaseClock } from "./registerPhaseClock";
import { prepareQuantities } from "../human-selection/prepareQuantities";
import { settleQuantities } from "../human-selection/settleQuantities";
import { schedulePerformance } from "./schedulePerformance";
import { standingExit } from "./standingExit";
import type { IHumanAction } from "../human-action/IHumanAction";
import { standWalker } from "../test/human-travel/standWalker";

const clock = registerPhaseClock({ register: (definition) => definition.execute });
const context: Context = {
  member: () => undefined, index: () => [], untracked: () => assert.fail(),
  size: () => assert.fail(), digest: (value) => JSON.stringify(value),
  service: (_, fn, input) => fn(input),
};

function call(performer: string, binding: Binding<string, string>, at: number): IPerformanceCall {
  return {
    performer, ordinal: 0, index: performer === "a" ? 0 : 1,
    action: {
      id: "act", at, program: { type: "reference", target: "program", id: "pick" },
      bindings: [{ type: "human", name: "actor", performer, binding }],
    },
    program: {
      id: "pick", outputs: ["play"], children: [[]],
      parameters: [{ name: "actor", type: "human" }],
      commands: [{ type: "compose", id: "play", input: "actor", law: {
        type: "human", timing: { type: "input" }, base: { type: "entered", props: {} },
        parts: [{ type: "inputs", name: "parts" }], policy: {},
      } }],
    },
  };
}

test("an upright landing projects both measured soles once and never borrows a cut exit", () => {
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const rig = prepareBarRig({ actor: "a",
    skeleton: { id: "person", bones: [{ bone: "hips", parent: null, constraint: null, rest: Transform.identity() }] },
    sites: ["soleLeft", "soleRight"].map((name, i) => ({ name, bone: "hips",
      frame: { ...frame, position: { x: i ? -0.1 : 0.1, y: 0, z: 0.125 } } })),
  });
  const item: IHumanAction = {
    standingEntry: frame,
    row: { action: "vault", performer: "a", program: "gym", occurrence: { root: "vault", path: [], iterations: [] },
      role: null, overlay: null, entry: 0, interval: { start: 0, end: 2 }, entryBase: "standing", exitBase: "standing",
      defaults: [], variations: [], requested: undefined, events: [], decisive: null,
      instants: [{ name: "end", filmSecond: 2 }] },
    parts: [{ type: "support", props: { keys: [{ time: "end", posture: "entered" }],
      contacts: (["left", "right"] as const).map((side) => ({ effector: { type: "foot", side },
        target: { type: "offset", of: { type: "site", entity: "mat", site: "surface" },
          transform: { ...frame, position: { x: side === "left" ? 0.1 : -0.1, y: 0, z: 0 } } } })),
    } }],
  };
  let reads = 0;
  const input = { ...call("a", {}, 0), bar: () => ({ rig, joints: [], get bones() {
    ++reads;
    return rig.resolve!({ skeleton: "person", root: null, joints: [] });
  } }), facts: { measures: [], stations: [{ id: "mat", site: "surface",
    frame: { ...frame, position: { x: 1, y: 0.25, z: 4 } } }] } };
  assert.equal(standingExit({ ...item, row: { ...item.row, interval: { start: 0, end: 1 } } }, input), undefined);
  const caught: IHumanAction = { ...item, parts: [{ type: "support", props: {
    keys: [{ time: "end", posture: { pitch: 0, roll: 0, yaw: 0, lift: 0, joints: {} } }],
    contacts: [{ effector: { type: "foot", side: "left" } },
      { effector: { type: "foot", side: "right" }, end: "lift" },
      { effector: { type: "foot", side: "right" }, start: "settle", target: { type: "site", site: "soleRight" } }],
  } }] };
  assert.equal(standingExit(caught, input), frame);
  assert.equal(reads, 0);
  assert.deepEqual(standingExit(item, input)?.position, { x: 1, y: 0.25, z: 3.875 });
  assert.equal(reads, 1);
  const support = item.parts[0]!;
  assert.ok(support.type === "support");
  const fullTurn: IHumanAction = { ...item, parts: [{ type: "support", props: {
    ...support.props,
    keys: [{ time: "end", posture: { pitch: 0, roll: 0, yaw: -360, lift: 0, joints: {} } }],
  } }] };
  assert.deepEqual(standingExit(fullTurn, input), { position: { x: 1, y: 0.25, z: 3.875 }, rotation: frame.rotation });
  const halfTurn: IHumanAction = { ...item, parts: [{ type: "support", props: {
    ...support.props,
    keys: [{ time: "end", posture: { pitch: 0, roll: 0, yaw: 180, lift: 0, joints: {} } }],
  } }] };
  const turned = standingExit(halfTurn, input);
  assert.ok(turned);
  assert.ok(nclose(turned.position.x, 1, 1e-12) && nclose(turned.position.y, 0.25, 1e-12) &&
    nclose(turned.position.z, 4.125, 1e-12));
  // A pitched sprint-start ("leaning") with terminal hand contacts still yields its upright foot midpoint.
  const sprintStart: IHumanAction = {
    ...item,
    row: { ...item.row, exitBase: "leaning" },
    parts: [{ type: "support", props: {
      keys: [{ time: "end", posture: { pitch: 75, roll: 0, yaw: 0, lift: 0, joints: {} } }],
      contacts: [
        ...(support.props.contacts ?? []),
        { effector: { type: "hand", side: "left" } },
        { effector: { type: "hand", side: "right" } },
      ],
    } }],
  };
  assert.deepEqual(standingExit(sprintStart, input)?.position, { x: 1, y: 0.25, z: 3.875 });
  assert.equal(standingExit(item, { ...input, facts: undefined }), undefined);
});

test("travel publishes the closing step on the placed clock without hashing the same route twice", () => {
  const entry = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const route = { type: "travel", props: {
    start: "move", end: "rest", arrivalFacing: "path",
    steps: { lead: "left", length: 0.3, period: 0.5, swing: 0.8, lift: 0.04 },
    target: { type: "world", transform: { ...entry, position: { x: 0, y: 0, z: 0.6 } } },
  } } as const;
  let digests = 0;
  const measured: Context = { ...context, digest: (value) => {
    ++digests;
    return context.digest(value);
  } };
  function prepare(first: string, nested = false) {
    const duration = { type: "operation", operation: { type: "input", name: "route" } } as const;
    const a = call("a", {
      timing: { phases: [
        { name: first, length: 1 },
        { name: "move", length: nested
          ? { type: "entered", family: "earlier", event: "arrival", otherwise: duration }
          : duration },
        { name: "rest", length: 2 },
      ] },
      decisive: "arrive", omitPhaseEvents: true, operands: { route },
    }, 3);
    const command = a.program.commands[0]!;
    const input = a.action.bindings[0]!;
    assert.ok(command.type === "compose" && input.type === "human");
    return prepareComposition(measured, clock, {
      ...command, law: { ...command.law, base: { type: "input", operation: "travel", name: "route" }, parts: [] },
    }, input, { root: a.program.id, path: ["play"], iterations: [] },
    { start: 3, prior: [], cues: [], parameters: {} }, true, () => entry,
    { call: { ...a, stance: (_, root) => standWalker(root) }, agree: () => assert.fail("No role shares this clock.") });
  }
  const result = prepare("wait");
  assert.ok(result.success);
  assert.equal(result.value.travelOffset, 1);
  assert.ok(nclose(result.value.clock.seconds, 4.5, 1e-12));
  assert.deepEqual(result.value.clock.events.map(({ name }) => name), ["lastFootfall", "arrive"]);
  assert.ok(result.value.clock.events.every(({ filmSecond }) => nclose(filmSecond, 2.5, 1e-12)));
  const nested = prepare("wait", true);
  assert.ok(nested.success);
  assert.deepEqual(nested.value.clock, result.value.clock);
  const conflict = prepare("arrive");
  assert.ok(!conflict.success && conflict.errors[0]!.kind === "conflict");
  assert.equal(digests, 0);
});

test("aimed phases share the action's entry pose and find a prop that nobody moved where it was staged", () => {
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const rig = prepareBarRig({
    actor: "a",
    skeleton: { id: "person", bones: [{ bone: "hips", parent: null, constraint: null, rest: Transform.identity() }] },
    sites: [{ name: "palmRight", bone: "hips", frame }],
  });
  const target = { type: "site", entity: "tool", site: "handle" } as const;
  const length = {
    type: "aimed",
    reach: { type: "effector", limb: "rightArm", side: "right", target },
    target: { type: "grip", side: "right", target },
  } as const;
  let solves = 0;
  let projections = 0;
  function run(at: number, lengths?: Record<string, number>) {
    const a: IPerformanceCall = {
      ...call("a", { timing: { phases: [{ name: "first", length }, { name: "later", length }] },
        groups: { parts: [] }, lengths }, at),
      entry: () => ({ ...frame, position: { ...frame.position, x: 2 } }),
      bar: () => ({ joints: [], rig: { ...rig, resolve: (pose) => {
        ++solves;
        return rig.resolve!(pose);
      } } }),
      facts: { stations: [], measures: [], targets: [{ id: "tool", site: "handle", fixed: false,
        get frame() {
          ++projections;
          return { ...frame, position: { ...frame.position, x: 3 } };
        }, aperture: 0.02 }] },
    };
    return schedulePerformance(context, clock, ["a"], [a], []);
  }
  const result = run(0);
  assert.ok(result.success);
  assert.ok(nclose(result.value.actions[0]!.interval.end, 2 * 0.59874, 1e-14));
  assert.equal(solves, 1);
  const late = run(1);
  assert.ok(late.success);
  assert.ok(nclose(late.value.actions[0]!.interval.end, 1 + 2 * 0.59874, 1e-14));
  assert.ok(run(0, { first: 1, later: 2 }).success);
  assert.equal(solves, 2);
  assert.equal(projections, 2);
});

test("paced transport measures entry travel once without needing a target aperture", () => {
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const rig = prepareBarRig({
    actor: "a",
    skeleton: { id: "person", bones: [{ bone: "hips", parent: null, constraint: null, rest: Transform.identity() }] },
    sites: [{ name: "palmRight", bone: "hips", frame }],
  });
  const from = { type: "site", entity: "tool", site: "handle" } as const;
  const to = { type: "root", entity: "table" } as const;
  const pace = { amount: 2, seconds: 1 };
  const hand = { type: "transport", pace,
    reach: { type: "effector", limb: "rightArm", side: "right", target: from } } as const;
  const transfer = { type: "transport", pace, reach: { type: "frames", from, to } } as const;
  let reads = 0;
  const phases = [hand, transfer, transfer, hand].map((length, index) => ({ name: "step" + index, length }));
  const a: IPerformanceCall = {
    ...call("a", { timing: { phases }, groups: { parts: [] } }, 0),
    entry: () => frame,
    bar: () => ({ joints: [], rig }),
    facts: { stations: [], measures: [], targets: [
      { id: "tool", site: "handle", fixed: true, get frame() {
        ++reads;
        return { ...frame, position: { x: 3, y: 0, z: 0 } };
      } },
      { id: "table", fixed: true, frame: { ...frame, position: { x: 3, y: 4, z: 0 } } },
    ] },
  };
  const result = schedulePerformance(context, clock, ["a"], [a], []);
  assert.ok(result.success);
  assert.equal(result.value.actions[0]!.interval.end, 7);
  assert.equal(reads, 2);
});

test("a free movement without a pace takes the performer's, and two hands end with the later one", () => {
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const at = (x: number) => ({ type: "world", transform: { ...frame, position: { ...frame.position, x } } }) as const;
  const travel = (x: number) => ({ type: "transport", reach: { type: "frames", from: at(0), to: at(x) } }) as const;
  const phases = [
    { name: "raise", length: { type: "longest", of: [travel(1), travel(3)] } },
    { name: "recover", length: { ...travel(2), pace: { amount: 1, seconds: 1 } } },
  ] as const;
  const a = call("a", { timing: { phases }, groups: { parts: [] } }, 0);
  const paced = schedulePerformance(context, clock, ["a"], [{ ...a, transport: { amount: 2, seconds: 1 } }], []);
  assert.ok(paced.success);
  assert.equal(paced.value.actions[0]!.interval.end, 1.5 + 2);
  const bare = schedulePerformance(context, clock, ["a"], [a], []);
  assert.ok(!bare.success);
  assert.equal(bare.errors[0]!.kind, "service");
});

test("a reach after a stand is measured once from the reference pose, which sway never enters", () => {
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const rig = prepareBarRig({
    actor: "a",
    skeleton: { id: "body", bones: [{ bone: "hips", parent: null, constraint: null, rest: Transform.identity() }] },
    sites: [{ name: "gripRight", bone: "hips", frame }],
  });
  const target = { type: "site", entity: "sponge", site: "handle" } as const;
  const length = { type: "aimed", target: 0, reach: {
    type: "effector", side: "right", limb: "rightArm", target,
    effector: { type: "hand", side: "right", surface: "grip" },
  } } as const;
  let reads = 0;
  function schedule(sway?: number) {
    const hold = call("a", { timing: { phases: [{ name: "wait", length: 1 }] },
      groups: { parts: [{ type: "stand", props: { sway } }] } }, 0);
    const pick = call("a", { timing: { phases: [{ name: "go", length }, { name: "back", length }] },
      groups: { parts: [] } }, 1);
    return schedulePerformance(context, clock, ["a"], [hold, {
      ...pick, ordinal: 1, action: { ...pick.action, id: "pick" }, entry: () => frame,
      bar: () => ({ rig, joints: [] }), facts: { measures: [], stations: [], targets: [{
        id: "sponge", site: "handle", fixed: false, get frame() {
          ++reads;
          return { ...frame, position: { x: 1, y: 0, z: 0 } };
        },
      }] },
    }], []);
  }
  for (const sway of [undefined, 0.1]) {
    const result = schedule(sway);
    assert.ok(result.success);
    assert.ok(nclose(result.value.actions[1]!.interval.end, 1 + 2 * 0.58574, 1e-14));
  }
  assert.equal(reads, 2);
});

test("alternate touches measure the entered fingertip once across distinct targets", () => {
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const rig = prepareBarRig({
    actor: "a",
    skeleton: { id: "person", bones: [{ bone: "hips", parent: null, constraint: null, rest: Transform.identity() }] },
    sites: [{ name: "indexTipLeft", bone: "hips", frame: { ...frame, position: { x: 1, y: 0, z: 0 } } }],
  });
  let reads = 0;
  let solves = 0;
  const sites = new Map(rig.sites);
  sites.get = (name) => { ++reads; return rig.sites.get(name); };
  const phases = Array.from({ length: 64 }, (_, i) => ({
    name: "touch" + i,
    length: {
      type: "aimed", target: 0,
      reach: { type: "effector", side: "left", limb: "leftArm",
        effector: { type: "hand", side: "left", surface: "indexTip" },
        target: { type: "site", entity: "panel", site: String(i % 2) } },
    },
  } as const));
  const a: IPerformanceCall = {
    ...call("a", { timing: { phases }, groups: { parts: [] } }, 0),
    entry: () => ({ ...frame, position: { x: 2, y: 0, z: 0 } }),
    bar: () => ({ joints: [], rig: { ...rig, sites, resolve: (pose) => {
      ++solves;
      return rig.resolve!(pose);
    } } }),
    facts: { stations: [], measures: [], targets: [4, 5].map((x, i) => ({
      id: "panel", site: String(i), fixed: true, frame: { ...frame, position: { x, y: 0, z: 0 } },
    })) },
  };
  const result = measureAimedSites({ phases }, a, 0);
  for (const [i, phase] of result.phases.entries())
    assert.deepEqual(phase.length, { type: "aimed", target: 0, reach: 1 + i % 2 });
  assert.equal(solves, 1);
  assert.equal(reads, 1);
});

test("a carried root reaches a world mark from the grip after a lead-in with another actor", () => {
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const at = (x: number) => ({ ...frame, position: { ...frame.position, x } });
  const rig = prepareBarRig({ actor: "a",
    skeleton: { id: "body", bones: [{ bone: "hips", parent: null, constraint: null, rest: Transform.identity() }] },
    sites: [{ name: "gripLeft", bone: "hips", frame: at(0.5) }],
  });
  const hold = call("a", { timing: { phases: [{ name: "wait", length: 1 }] }, groups: { parts: [] } }, 0);
  const place = call("a", { timing: { phases: [{ name: "move", length: {
    type: "aimed", target: 0, reach: { type: "frames",
      from: { type: "root", entity: "parcel" }, to: { type: "world", transform: at(3.25) } },
  } }] }, groups: { parts: [] } }, 1);
  const result = schedulePerformance(context, clock, ["a", "b"], [hold, {
    ...place, ordinal: 1, action: { ...place.action, id: "put" }, entry: () => at(2),
    bar: () => ({ rig, joints: [] }), facts: { measures: [], stations: [], attachments: [{
      id: "parcel", hold: { type: "grip", subject: "a", side: "left", frame: at(0.25) }, sites: [],
    }] },
  }], []);
  assert.ok(result.success);
  assert.ok(nclose(result.value.actions[1]!.interval.end, 1 + 0.58574, 1e-14));
});

test("only a stationary closure at the seam preserves the tool tip for the next reach", () => {
  let reads = 0;
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const from = { type: "site", entity: "tool", site: "tip" } as const;
  const to = { type: "site", entity: "socket", site: "mouth" } as const;
  const length = { type: "aimed", reach: { type: "frames", from, to }, target: 0 } as const;
  function run(start: number, time: string) {
    const first = call("a", { timing: { phases: [{ name: "take", length: 1 }] },
      groups: { parts: [{ type: "gripOn", props: { side: "right", take: true, time,
        target: { type: "site", entity: "tool", site: "shaft" } } }] } }, 0);
    const next = call("a", { timing: { phases: [{ name: "go", length }, { name: "back", length }] },
      groups: { parts: [] } }, start);
    return schedulePerformance(context, clock, ["a"], [first, {
      ...next, action: { ...next.action, id: "insert" }, ordinal: 1,
      facts: { stations: [], measures: [], targets: [
        { id: "tool", site: "tip", fixed: false, get frame() { ++reads; return frame; } },
        { id: "socket", site: "mouth", fixed: false, frame: { ...frame, position: { x: 1, y: 0, z: 0 } } },
      ] },
    }], []);
  }
  const result = run(1, "end");
  assert.ok(result.success);
  assert.ok(nclose(result.value.actions[1]!.interval.end, 1 + 2 * 0.58574, 1e-14));
  assert.ok(!run(2, "end").success);
  assert.ok(!run(1, "start").success);
  assert.equal(reads, 1);
});

test("two sites of one rigid link are measured in the prop at any instant, and an articulated site is not", () => {
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const at = (y: number) => ({ ...frame, position: { ...frame.position, y } });
  function reach(from: string | undefined, to: string, change: Partial<IPerformanceCall>, start: number) {
    const opening: IAutoMovieMotionFrameTarget = from === undefined
      ? { type: "root", entity: "case" } : { type: "site", entity: "case", site: from };
    const phase = { name: "seat", length: { type: "aimed", target: 0, reach: { type: "frames",
      from: opening, to: { type: "site", entity: "case", site: to } } } } as const;
    const { length } = measureAimedSites({ phases: [phase] }, { ...call("a", {}, start), ...change }, start).phases[0]!;
    return typeof length === "object" && length.type === "aimed" ? length.reach : undefined;
  }
  const sites = [{ id: "entry", frame: at(0.75) }, { id: "seat", frame: at(0.25) },
    { id: "slide", frame: at(0.5), rides: "slider" }];
  const worn = { measures: [], stations: [], attachments: [{ id: "case", hold: { type: "fitted" }, sites }] } as const;
  const placed = { measures: [], stations: [], targets: [...sites, { frame, id: undefined }].map(({ id, ...site }) => ({
    ...site, id: "case", ...(id === undefined ? {} : { site: id }), fixed: false,
  })) };
  const base = call("a", {}, 0).action;
  for (const facts of [worn, placed]) {
    assert.equal(reach("entry", "seat", { facts, ordinal: 3 }, 7), 0.5);
    assert.equal(reach(undefined, "seat", { facts, ordinal: 3 }, 7), 0.25);
    assert.equal(reach("entry", "seat", { facts, action: { ...base, overlay: "walk" } }, 7), 0.5);
    assert.equal(typeof reach("entry", "slide", { facts, ordinal: 3 }, 7), "object");
  }
});

test("a reach to the performer's own body is measured only from the entered pose", () => {
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const at = (x: number) => ({ ...frame, position: { ...frame.position, x } });
  const rig = prepareBarRig({ actor: "a",
    skeleton: { id: "body", bones: [{ bone: "hips", parent: null, constraint: null, rest: Transform.identity() },
      { bone: "rightHand", parent: "hips", constraint: null,
        rest: { ...Transform.identity(), translation: { x: 0.125, y: 0, z: 0 } } }] },
    sites: [{ name: "palmRight", bone: "hips", frame: at(0.25) }, { name: "sternum", bone: "hips", frame: at(0.75) },
      { name: "forehead", bone: "hips", frame: at(2) }],
  });
  const sternum = { type: "site", site: "sternum" } as const, forehead = { type: "site", site: "forehead" } as const;
  const effector = { type: "effector", limb: "rightArm", side: "right", target: sternum } as const;
  const phases = [
    { name: "approach", length: { type: "aimed", target: 0, reach: effector } },
    { name: "wrist", length: { type: "aimed", target: 0,
      reach: { ...effector, effector: { type: "hand", side: "right", surface: "wrist" } } } },
    { name: "touch", length: { type: "aimed", target: 0, reach: { type: "frames", from: sternum, to: forehead } } },
  ] as const;
  function measure(ordinal: number) {
    return measureAimedSites({ phases }, { ...call("a", {}, 4), ordinal, entry: () => at(3),
      bar: () => ({ rig, joints: [] }) }, 4).phases.map(({ length }) =>
      typeof length === "object" && length.type === "aimed" && typeof length.reach === "number" ? length.reach : null);
  }
  assert.deepEqual(measure(0), [0.5, 0.625, 1.25]);
  assert.deepEqual(measure(1), [null, null, null]);
});

test("a reach to a place stated from known points is measured where playback puts it, and only a body needs an entry", () => {
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const at = (x: number, y = 0) => ({ ...frame, position: { x, y, z: 0 } });
  const rig = { ...prepareBarRig({ actor: "a",
    skeleton: { id: "body", bones: [{ bone: "hips", parent: null, constraint: null, rest: Transform.identity() },
      { bone: "chest", parent: "hips", constraint: null, rest: { ...Transform.identity(), translation: { x: 0, y: 1, z: 0 } } }] },
    sites: [] }), measures: new Map([["forearm", 0.25]] as const) };
  const mug = { type: "site", entity: "mug", site: "base" } as const;
  /** A quarter turn on the table, which leaves the point where the world puts it. */
  const table: IAutoMovieMotionFrameTarget = { type: "proportional", of: { type: "world", transform: at(3) }, axes: "world", yaw: 90,
    y: { metres: 4 } };
  const beside: IAutoMovieMotionFrameTarget = { type: "proportional", of: mug, x: { shares: { forearm: 2 } } };
  const chest: IAutoMovieMotionFrameTarget = { type: "offset", of: { type: "link", link: "chest" }, transform: at(0, 2) };
  function reach(ordinal: number, to: IAutoMovieMotionFrameTarget) {
    const phase = { name: "go", length: { type: "aimed", target: 0, reach: { type: "frames", from: mug, to } } } as const;
    const { length } = measureAimedSites({ phases: [phase] }, { ...call("a", {}, 4), ordinal, entry: () => at(0),
      bar: () => ({ rig, joints: [] }), facts: { measures: [], stations: [],
        targets: [{ id: "mug", site: "base", fixed: true, frame: at(0) }] } }, 4).phases[0]!;
    return typeof length === "object" && length.type === "aimed" && typeof length.reach === "number" ? length.reach : null;
  }
  assert.equal(reach(1, table), 5);
  assert.equal(reach(1, beside), 0.5);
  assert.equal(reach(0, chest), 3);
  assert.equal(reach(1, chest), null);
  // The stance is not known before the feet are placed.
  assert.equal(reach(0, { type: "proportional", of: mug, axes: "stance" }), null);
});

test("a worn prop and the prop mounted in it are reached where the wearer's bone carries them", () => {
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const at = (x: number) => ({ ...frame, position: { ...frame.position, x } });
  const rig = prepareBarRig({ actor: "a",
    skeleton: { id: "body", bones: [{ bone: "hips", parent: null, constraint: null, rest: Transform.identity() }] },
    sites: [{ name: "palmRight", bone: "hips", frame }],
  });
  function schedule(entity: string, at0: number) {
    const target = { type: "site", entity, site: "handle" } as const;
    const take = call("a", { timing: { phases: [{ name: "take", length: { type: "aimed", target: 0,
      reach: { type: "effector", limb: "rightArm", side: "right", target } } }] }, groups: { parts: [] } }, at0);
    return schedulePerformance(context, clock, ["a"], [{ ...take, entry: () => at(2), bar: () => ({ rig, joints: [] }),
      facts: { measures: [], stations: [], attachments: [
        { id: "blade", hold: { type: "mounted", prop: "case", site: "mouth", frame: at(0.125) },
          sites: [{ id: "handle", frame: at(0.25) }] },
        { id: "case", hold: { type: "worn", subject: "a", bone: "hips", frame: at(0.5) },
          sites: [{ id: "mouth", frame: at(0.125) }, { id: "handle", frame: at(0.5) }] },
      ] } }], []);
  }
  for (const [entity, start] of [["case", 0], ["case", 1], ["blade", 0], ["blade", 1]] as const) {
    const result = schedule(entity, start);
    assert.ok(result.success);
    assert.ok(nclose(result.value.actions[0]!.interval.end, start + 0.58574, 1e-14));
  }
});

test("shuffle steps close after both feet land and stay inside the action", () => {
  function shuffle(count: number, type: "step" | "drag", overlap: boolean) {
    const a: IPerformanceCall = call("a", {
      timing: { phases: [
        { name: "lead", length: 1 }, { name: "follow", length: 2 }, { name: "hold", length: 3 },
      ] },
      decisive: "step1", omitPhaseEvents: true,
      groups: { parts: [{ type: "stepShuffle", props: {
        count, start: "lead", end: "follow", travel: { x: 1, y: 0, z: 0 },
        follow: { type, start: overlap ? "lead" : "follow", end: "hold" },
      } }] },
    }, 2);
    return schedulePerformance(context, clock, ["a"], [a], []);
  }
  for (const result of [shuffle(2, "step", false), shuffle(2, "drag", true)]) {
    assert.ok(result.success);
    const row = result.value.actions[0]!;
    assert.equal(row.decisive, 5);
    assert.deepEqual(row.events.map(({ name, filmSecond }) => [name, filmSecond]), [["step1", 5], ["step2", 8]]);
  }
  for (const result of [shuffle(3, "step", false), shuffle(1, "step", true), shuffle(0, "drag", false)])
    assert.ok(!result.success && result.errors[0]!.kind === "timing");
});

test("entered intervals use the previous published event and compare the declared acting sides", () => {
  function action(id: string, at: number, other?: true, family = "phrase"): IPerformanceCall {
    const source = call("a", {
      family, timing: { phases: [
        { name: "lead", length: { type: "entered", family: "phrase", event: "accent", otherwise: 1,
          interval: { limb: "hand", side: { type: "dominant", limb: "hand", other }, same: 4, alternating: 3 } } },
        { name: "accent", length: 1 },
      ] }, groups: { parts: [] },
    }, at);
    return { ...source, action: { ...source.action, id } };
  }
  for (const [family, other, expected] of [
    ["phrase", undefined, 5], ["phrase", true, 4], ["different", true, 3],
  ] as const) {
    const result = schedulePerformance(context, clock, ["a"],
      [action("first", 0, undefined, family), action("second", 2, other)], []);
    assert.ok(result.success);
    assert.equal(result.value.actions[1]!.events.find((event) => event.name === "accent")?.filmSecond, expected);
  }
});

test("an occurrence draws one repeatable reaction interval for the declared sense", () => {
  function reaction(seed: string, sense: "seen" | "heard") {
    const action = call("a", {
      timing: { phases: [
        { name: "wait", length: { type: "latency", sense }, event: false, fixed: true },
        { name: "move", length: 1 },
      ] }, groups: { parts: [] },
    }, 0);
    const result = schedulePerformance(context, clock, ["a"], [action], [], {
      performers: [{ id: "a", seed }], props: [],
    });
    assert.ok(result.success);
    const row = result.value.actions[0]!;
    assert.ok(!row.events.some(({ name }) => name === "wait"));
    const time = row.instants.find(({ name }) => name === "move")!.filmSecond;
    assert.ok(time > 0 && row.interval.end === time + 1);
    return time;
  }
  const seen = reaction("one", "seen");
  assert.equal(reaction("one", "seen"), seen);
  assert.notEqual(reaction("one", "heard"), seen);
  assert.notEqual(reaction("two", "seen"), seen);
});

test("diagnosis never substitutes a pose or an entered clock across a missing predecessor", () => {
  function action(id: string, ordinal: number, reads: "pose" | "clock" | "none"): IPerformanceCall {
    const source = call("a", {
      timing: { phases: [{ name: "wait", length: reads === "clock"
        ? { type: "entered", family: "phrase", event: "accent", otherwise: 1 }
        : ordinal ? 1 : -1 }] }, groups: { parts: [] },
      operands: { stance: { type: "stand", props: {} } },
    }, ordinal);
    const command = source.program.commands[0]!;
    assert.ok(command.type === "compose");
    return { ...source, ordinal, action: { ...source.action, id }, program: {
      ...source.program, commands: [{ ...command, law: { ...command.law,
        base: reads === "pose" ? command.law.base : { type: "input", operation: "stand", name: "stance" },
      } }],
    } };
  }
  const calls = [action("bad", 0, "none"), action("entered", 1, "pose"),
    action("history", 2, "clock"), action("independent", 3, "none")];
  const report = schedulePerformance(context, clock, ["a"], calls, [], undefined, true);
  assert.ok(!report.success);
  assert.deepEqual(report.errors.map((error) => error.firstDroppedAction), [undefined, "bad", "bad"]);
  assert.deepEqual(report.value.actions.map((row) => row.action), ["independent"]);
  assert.deepEqual(report.value.humans?.map(({ row }) => row.action), ["independent"]);
  const strict = schedulePerformance(context, clock, ["a"], calls, []);
  assert.ok(!strict.success && !strict.value.actions.length);
  // Every action behind the dropped one names it, however far the chain runs.
  assert.deepEqual(strict.errors.map((error) => error.firstDroppedAction), [undefined, "bad", "bad", "bad"]);
  assert.ok(strict.errors.slice(1).every((error) => error.reason.includes('"bad"')));
});

test("mechanism events follow the drive window independently of touch and withdrawal", () => {
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  for (const separate of [false, true]) {
    const action = call("a", {
      timing: { phases: ["approach", "contact", "push", "withdraw"].map((name) => ({ name, length: 1 })) },
      groups: { parts: [{ type: "gripDrive", props: {
        target: { type: "world", transform: frame },
        effector: { type: "hand", side: "right", surface: "indexTip" },
        mechanism: { type: "press", travel: 0.01 }, time: "contact",
        ...(separate ? { driveStart: "push", holdEnd: "withdraw" } : {}),
      } }] },
    }, 2);
    const result = schedulePerformance(context, clock, ["a"], [action], []);
    assert.ok(result.success);
    const row = result.value.actions[0]!;
    assert.equal(row.events.find(({ name }) => name === "drive")?.filmSecond, separate ? 4 : 3);
    assert.equal(row.events.find(({ name }) => name === "driven")?.filmSecond, separate ? 5 : 6);
  }
});

test("phase selection times only the branch of the entered hand", () => {
  const action = call("a", {
    timing: { phases: [{ name: "hold", length: {
      type: "sided", by: { type: "dominant", limb: "hand" }, left: 2, right: 3,
    } }] }, groups: { parts: [] },
  }, 1);
  for (const hand of ["left", "right"] as const) {
    const result = schedulePerformance(context, clock, ["a"], [action], [], {
      performers: [{ id: "a", profile: { proficiency: { type: "level", level: "trained" }, dominance: { hand } } }], props: [],
    });
    assert.ok(result.success);
    assert.equal(result.value.actions[0]!.interval.end, hand === "left" ? 3 : 4);
  }
});

test("holder selection sees a later-listed performer's closure at the entry seam", () => {
  const a = call("a", { sided: {
    by: { type: "holder", prop: "load", of: "b" },
    left: { timing: { phases: [{ name: "wait", length: 3 }] }, groups: { parts: [] } },
    right: { timing: { phases: [{ name: "wait", length: 1 }] }, groups: { parts: [] } },
  } }, 1);
  const b = call("b", { timing: { phases: [{ name: "take", length: 1 }] },
    groups: { parts: [{ type: "gripOn", props: {
      target: { type: "site", entity: "load", site: "handle" }, side: "left", time: "end", take: true,
    } }] } }, 0);
  for (const calls of [[a, b], [b, a]]) {
    const result = schedulePerformance(context, clock, ["a", "b"], calls, [], {
      performers: [{ id: "a" }, { id: "b" }], props: [{ id: "load" }],
    });
    assert.ok(result.success);
    assert.equal(result.value.actions.find((row) => row.performer === "a")?.interval.end, 4);
  }
});

test("a reply pinned to the start of the answer places in either cast order while a wait for its end is a cycle", () => {
  function step(performer: string, id: string, ordinal: number, binding: Binding<string, string>,
    pin?: { name: string; anchor: string; event: string }): IPerformanceCall {
    const base = call(performer, binding, 0);
    return { ...base, ordinal, action: { ...base.action, id, at: undefined, ...(pin && { pins: [{ name: pin.name, at: {
      type: "instant", performer: "a", anchor: pin.anchor, calls: [], iterations: [], name: pin.event,
    } }] }) } };
  }
  const wait = (length: number): Binding<string, string> =>
    ({ timing: { phases: [{ name: "wait", length }] }, groups: { parts: [] } });
  const swing: Binding<string, string> = { timing: { phases: [
    { name: "wind", length: 0.25 }, { name: "ready", length: 0.5 },
  ] }, groups: { parts: [] } };
  // The answer reads the hand of "b" at its own start, which places every
  // earlier action of "b" and must leave the later ones alone.
  const answer: Binding<string, string> = { sided: {
    by: { type: "holder", prop: "load", of: "b" },
    left: { timing: { phases: [{ name: "wait", length: 1 }] }, groups: { parts: [] } },
    right: { timing: { phases: [{ name: "wait", length: 3 }] }, groups: { parts: [] } },
  } };
  function run(event: string, flip: boolean) {
    const a = [step("a", "open", 0, wait(1)), step("a", "answer", 1, answer), step("a", "close", 2, wait(1))];
    const b = [step("b", "rest", 0, wait(0.25)), step("b", "reply", 1, swing, { name: "ready", anchor: "answer", event }),
      step("b", "last", 2, swing, { name: "ready", anchor: "close", event: "start" })];
    return schedulePerformance(context, clock, ["a", "b"], flip ? [...b, ...a] : [...a, ...b], [], {
      performers: [{ id: "a" }, { id: "b" }],
      props: [{ id: "load", held: { subject: "b", side: "left", site: "handle" } }],
    });
  }
  for (const flip of [false, true]) {
    const placed = run("start", flip);
    assert.ok(placed.success, JSON.stringify(placed));
    assert.deepEqual(new Map(placed.value.actions.map((row) => [row.action, row.interval])), new Map([
      ["open", { start: 0, end: 1 }], ["answer", { start: 1, end: 2 }], ["close", { start: 2, end: 3 }],
      ["rest", { start: 0, end: 0.25 }], ["reply", { start: 0.75, end: 1.5 }], ["last", { start: 1.75, end: 2.5 }],
    ]));
    const cyclic = run("end", flip);
    assert.ok(!cyclic.success);
    assert.ok(cyclic.errors.some((error) => error.kind === "cycle"));
  }
});

test("reading a peer's hand leaves alone the peer's act that departs once the reading action ends", () => {
  const wait = (length: number): Binding<string, string> =>
    ({ timing: { phases: [{ name: "wait", length }] }, groups: { parts: [] } });
  const take = call("a", { sided: {
    by: { type: "holder", prop: "load", of: "b" },
    left: { timing: { phases: [{ name: "wait", length: 1 }] }, groups: { parts: [] } },
    right: { timing: { phases: [{ name: "wait", length: 3 }] }, groups: { parts: [] } },
  } }, 0.5);
  const rest = call("b", wait(0.25), 0);
  const base = call("b", wait(2), 0);
  // Its departure waits for the reading action, so it cannot have moved the prop yet.
  const reply: IPerformanceCall = { ...base, ordinal: 1, action: { ...base.action, id: "reply",
    at: { type: "join", after: [{ performer: "a", action: "act" }] } } };
  const last: IPerformanceCall = { ...base, ordinal: 2, action: { ...base.action, id: "last", at: undefined } };
  for (const calls of [[take, rest, reply, last], [rest, reply, last, take]]) {
    const result = schedulePerformance(context, clock, ["a", "b"], calls, [], {
      performers: [{ id: "a" }, { id: "b" }],
      props: [{ id: "load", held: { subject: "b", side: "left", site: "handle" } }],
    });
    assert.ok(result.success, JSON.stringify(result));
    assert.deepEqual(new Map(result.value.actions.map((row) => [row.performer + row.action, row.interval])), new Map([
      ["aact", { start: 0.5, end: 1.5 }], ["bact", { start: 0, end: 0.25 }],
      ["breply", { start: 1.5, end: 3.5 }], ["blast", { start: 3.5, end: 5.5 }],
    ]));
  }
});

test("a loaded hand omits its free gesture while retaining its custody branch", () => {
  const cue = { type: "cue", props: { entity: "a", name: "signal", time: "hold" } } as const;
  const a = call("a", { timing: { phases: [{ name: "hold", length: 1 }] }, groups: { parts: [
    { type: "freeHand", side: "right", operation: cue },
    { type: "holdsProp", prop: "load", side: "right", operation: cue },
  ] } }, 0);
  const result = schedulePerformance(context, clock, ["a"], [a], [], {
    performers: [{ id: "a" }], props: [{ id: "load", held: { subject: "a", side: "right", site: "handle" } }],
  });
  assert.ok(result.success);
  assert.deepEqual(result.value.humans?.[0]?.parts.map((part) => part.type), ["entered", "cue"]);
});

test("a pinned departure preserves measured spans and publishes one chain on a forward reference", () => {
  const a = call("a", { timing: { phases: [
    { name: "approach", length: 0.5, fixed: true }, { name: "hold", length: 2 },
  ], names: { hold: "touch" } }, groups: { parts: [] } }, 0);
  const b = call("b", { timing: { phases: [{ name: "wait", length: 3 }] }, groups: { parts: [] } }, 0);
  const requested = { type: "instant", performer: "b", anchor: "act", calls: [],
    iterations: [], name: "end", offset: 0.25 } as const;
  const pins = [{ name: "touch", at: requested }, { name: "end", at: 5.25 }];
  const entries: number[] = [];
  const result = schedulePerformance(context, (ctx, key) => {
    entries.push(key.input.start);
    return clock(ctx, key);
  }, ["a", "b"], [{ ...a, action: { ...a.action, at: undefined, pins } }, b], []);
  assert.ok(result.success);
  assert.deepEqual(entries, [0, 0, 2.75]);
  assert.deepEqual(result.value.actions.map((row) => row.interval), [
    { start: 2.75, end: 5.25 }, { start: 0, end: 3 },
  ]);
  assert.equal(result.value.humans?.length, 2);
  assert.equal(result.value.actions[0]!.events.find((item) => item.name === "touch")?.filmSecond, 3.25);
  for (const action of [
    { ...a.action, pins },
    { ...a.action, at: undefined, pins: [...pins, { name: "hold", at: 4 }] },
    { ...a.action, at: undefined, pins: [{ name: "touch", at: 0.25 }] },
  ]) {
    const refused = schedulePerformance(context, clock, ["a", "b"], [{ ...a, action }, b], []);
    assert.ok(!refused.success);
    assert.equal(refused.errors[0]!.kind, "timing");
    assert.deepEqual(refused.value?.actions.map((item) => item.performer), ["b"]);
  }
});

test("the phase query depends on just the longest consumed beat prefix after entry", () => {
  const source = { type: "cues", entity: "band" } as const;
  const a = call("a", { timing: { phases: [
    { name: "lead", length: { type: "beat", source, count: 1, index: 0 } },
    { name: "settle", length: { type: "beat", source, count: 2, index: 2 } },
  ] }, groups: { parts: [] } }, 2);
  const projections: number[][] = [];
  for (const late of [6, 7]) {
    const cues = [1, 2, 4, late].map((filmSecond, index) => ({ track: "band", event: "beat", index, filmSecond }));
    cues.push({ track: "band", event: "downbeat", index: 0, filmSecond: 3 });
    const result = schedulePerformance(context, (ctx, key) => {
      projections.push(key.input.cues.map((cue) => cue.filmSecond));
      return clock(ctx, key);
    }, ["a"], [a], cues);
    assert.ok(result.success);
    assert.equal(result.value.actions[0]!.interval.end, 6);
  }
  assert.deepEqual(projections, [[2, 4], [2, 4]]);
});

test("a zero-span sequence refuses at the declaration while coincident cues can share a phase", () => {
  const a = call("a", { groups: { parts: [] } }, 0);
  const command = a.program.commands[0]!;
  const input = a.action.bindings[0]!;
  assert.ok(command.type === "compose" && input.type === "human");
  for (const length of [0, 1]) {
    const result = prepareComposition(context, clock, {
      ...command, law: { ...command.law, timing: { type: "sequence", props: { phases: [
        { name: "ready", length: 0 }, { name: "hold", length },
      ] } } },
    }, input, { root: a.program.id, path: ["play"], iterations: [] },
    { start: 0, prior: [], cues: [], parameters: {} }, true);
    if (length === 0) {
      assert.ok(!result.success);
      assert.deepEqual(result.errors[0]!.segments, ["timing", "props", "phases"]);
    } else {
      assert.ok(result.success);
      assert.deepEqual(result.value.clock.spans, [0, 1]);
    }
  }
});

test("a phase cycle points to the wait that closes it and never places either participant", () => {
  function waiting(actor: string, peer: string) {
    return call(actor, { timing: { phases: [
      { name: "wait", length: { type: "longest", of: [1, {
        type: "until", against: { performer: peer, action: "act" }, event: "end",
      }] } },
    ] }, groups: { parts: [] } }, 0);
  }
  const result = schedulePerformance(context, clock, ["a", "b"], [waiting("a", "b"), waiting("b", "a")], []);
  assert.ok(!result.success);
  assert.equal(result.errors[0]!.kind, "cycle");
  assert.deepEqual(result.errors[0]!.segments.slice(-6), ["phases", 0, "length", "of", 1, "against"]);
  assert.equal(result.value?.actions.length, 0);
});

test("late actions seek the same beat track without rescanning expired beats", () => {
  let reads = 0;
  const cues = Array.from({ length: 1024 }, (_, index) => ({
    track: "band", event: "beat", index, get filmSecond() { ++reads; return index; },
  }));
  const actors = Array.from({ length: 32 }, (_, i) => "cast" + i);
  const calls = actors.map((actor, i) => call(actor, { timing: { phases: [
    { name: "lead", length: { type: "beat", source: { type: "cues", entity: "band" }, count: 2, index: 1 } },
  ] }, groups: { parts: [] } }, 900 + i));
  const result = schedulePerformance(context, clock, actors, calls, cues);
  assert.ok(result.success);
  assert.deepEqual(result.value.actions.map((a) => a.interval.end), actors.map((_, i) => 901 + i));
  assert.ok(reads < 3 * cues.length, String(reads));
});

test("an internal pin preserves the source clock and all coincident events after a nonzero opening", () => {
  const before = call("a", { timing: { phases: [{ name: "wait", length: 3.3 }] }, groups: { parts: [] } }, 0);
  const wave = call("a", { timing: { phases: [
    { name: "up", length: 0.35 }, { name: "stroke", length: 0.30 }, { name: "fall", length: 0.2 },
  ], names: { fall: "strokeEnd" } }, groups: { parts: [] } }, 0);
  for (const at of [5.470000000000001, 4.6]) {
    const answer = schedulePerformance(context, clock, ["a"], [before, { ...wave, ordinal: 1,
      action: { ...wave.action, id: "wave", at: undefined, pins: [{ name: "strokeEnd", at }] } }], []);
    assert.ok(answer.success);
    const row = answer.value.actions[1]!;
    assert.equal(row.entry, at - (0.35 + 0.3));
    assert.equal(row.instants.find((x) => x.name === "strokeEnd")?.filmSecond, at);
    assert.equal(row.events.find((x) => x.name === "strokeEnd")?.filmSecond, at);
  }
});

test("approaching a partner after they move or a prop site resolves sternum gap and arrival facing", () => {
  const origin = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const partnerStart = { position: { x: 0, y: 0, z: 4 }, rotation: { x: 0, y: 1, z: 0, w: 0 } };
  const makeRig = (actor: string) => prepareBarRig({
    actor,
    skeleton: { id: actor, bones: [{ bone: "hips", parent: null, constraint: null, rest: Transform.identity() }] },
    sites: [{ name: "sternum", bone: "hips", frame: { position: { x: 0, y: 1.3, z: 0.12 }, rotation: origin.rotation } }],
  });
  const rigA = makeRig("a");
  const rigB = makeRig("b");
  const bonesA = rigA.resolve!({ skeleton: "a", root: null, joints: [] });
  const bonesB = rigB.resolve!({ skeleton: "b", root: null, joints: [] });
  const facts: NonNullable<IPerformanceCall["facts"]> = {
    measures: [
      { actor: "a", name: "hipHeight", value: 0.93 },
      { actor: "a", name: "thigh", value: 0.43 },
      { actor: "a", name: "shank", value: 0.43 },
      { actor: "b", name: "hipHeight", value: 0.93 },
      { actor: "b", name: "thigh", value: 0.43 },
      { actor: "b", name: "shank", value: 0.43 },
    ],
    stations: [],
    targets: [{ id: "switch", site: "press", frame: { position: { x: 0, y: 1.1, z: 2.5 }, rotation: origin.rotation }, fixed: true }],
  };
  function travelCall(performer: string, id: string, index: number, ordinal: number, at: number | undefined,
    route: IAutoMovieMotionHumanPartTravel<string>): IPerformanceCall {
    const base = call(performer, {
      timing: { phases: [{ name: "walk", length: { type: "operation", operation: { type: "input", name: "route" } } }] },
      operands: { route },
    }, at ?? 0);
    return {
      ...base, index, ordinal, facts,
      action: { ...base.action, id, at },
      program: {
        ...base.program,
        commands: [{ type: "compose", id: "play", input: "actor", law: {
          type: "human", timing: { type: "input" },
          base: { type: "input", operation: "travel", name: "route" },
          parts: [], policy: {},
        } }],
      },
      stance: (_, root) => standWalker(root),
      entry: () => performer === "a" ? origin : partnerStart,
      performerEntry: (who) => who === "a" ? origin : who === "b" ? partnerStart : undefined,
      bar: () => performer === "a" ? { rig: rigA, joints: [], bones: bonesA } : { rig: rigB, joints: [], bones: bonesB },
      performerBar: (who) => who === "a" ? { rig: rigA, joints: [], bones: bonesA }
        : who === "b" ? { rig: rigB, joints: [], bones: bonesB } : undefined,
    };
  }
  const bWalk = travelCall("b", "bWalk", 1, 0, 0, {
    type: "travel",
    props: {
      start: "start", end: "end", arrivalFacing: "entry",
      target: { type: "world", transform: { position: { x: 0, y: 0, z: 3 }, rotation: partnerStart.rotation } },
    },
  });
  // b ends at z = 3 facing -Z, so b's sternum is at z = 3 - 0.12 = 2.88.
  // a approaches b's sternum at personal gap (1.0 m) starting at t = 4 (after b finishes):
  // a stops at z = 2.88 - 1.0 - 0.12 = 1.76 facing +Z.
  const aApproach = travelCall("a", "aApproach", 0, 0, 4, {
    type: "travel",
    props: {
      start: "start", end: "end",
      target: { kind: "person", subject: "b", region: "sternum" },
      gap: { distance: 1 },
    },
  });
  const aProp = travelCall("a", "aProp", 0, 1, undefined, {
    type: "travel",
    props: {
      start: "start", end: "end",
      target: { kind: "prop", subject: "switch", point: "press" },
      gap: { distance: 0.15 },
    },
  });
  const result = schedulePerformance(context, clock, ["a", "b"], [aApproach, aProp, bWalk], []);
  assert.ok(result.success, JSON.stringify(result));
  const first = result.value.humans?.find((h) => h.row.action === "aApproach");
  const second = result.value.humans?.find((h) => h.row.action === "aProp");
  assert.ok(first?.travel && second?.travel);
  assert.ok(nclose(first.travel.exit.position.z, 1.76, 1e-12), String(first.travel.exit.position.z));
  assert.ok(nclose(second.travel.exit.position.z, 2.23, 1e-12), String(second.travel.exit.position.z));
});

test("fixed-window travel fits measured steps and publishes per-foot toe-off and heel-strike events", () => {
  const origin = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const facts: NonNullable<IPerformanceCall["facts"]> = {
    measures: [
      { actor: "a", name: "hipHeight", value: 0.93 },
      { actor: "a", name: "thigh", value: 0.43 },
      { actor: "a", name: "shank", value: 0.43 },
    ],
    stations: [],
  };
  const route: IAutoMovieMotionHumanPartTravel<string> = {
    type: "travel",
    props: {
      start: "start", end: "arrive", arrivalFacing: "path",
      target: { type: "world", transform: { position: { x: 0, y: 0, z: 2.0 }, rotation: origin.rotation } },
    },
  };
  const base = call("a", {
    timing: { phases: [
      { name: "move", length: 2.2, fixed: true, event: false },
      { name: "arrive", length: 0.5, fixed: true },
    ] },
    operands: { route },
  }, 0);
  const carry: IPerformanceCall = {
    ...base, facts,
    program: {
      ...base.program,
      commands: [{ type: "compose", id: "play", input: "actor", law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", operation: "travel", name: "route" },
        parts: [], policy: { decisive: "arrive" },
      } }],
    },
    stance: (_, root) => standWalker(root),
    entry: () => origin,
  };
  const result = schedulePerformance(context, clock, ["a"], [carry], []);
  assert.ok(result.success, JSON.stringify(result));
  const row = result.value.actions[0]!;
  assert.ok(nclose(row.interval.end, 2.7, 1e-12));
  const names = new Set(row.events.map((e) => e.name));
  assert.ok(names.has("rightToeOff1") && names.has("rightHeelStrike1"));
  assert.ok(names.has("leftToeOff1") && names.has("leftHeelStrike1"));
  assert.ok(names.has("rightHeelStrike2"));
  assert.ok(names.has("lastFootfall") && names.has("arrive"));
});

test("registerPhaseClock refuses a phase that states no length of its own", () => {
  for (const key of ["grip.load", "grip.closure", "handover.overlap", "grip.open"] as const) {
    const refused = clock(context, {
      type: "content",
      input: {
        start: 0, cues: [], prior: [], parameters: {},
        sequence: { phases: [{ name: "bad", length: { type: "default", key } }] },
      },
    });
    assert.equal(refused.success, false, key);
  }
});

test("missing phase length refuses cleanly without throwing during scheduling", () => {
  const missing = call("a", {
    timing: { phases: [{ name: "roll", length: undefined as unknown as number }] },
  }, 0);
  const result = schedulePerformance(context, clock, ["a"], [missing], []);
  assert.equal(result.success, false);
});

test("a reach waits for the act that moves its prop, whoever plays it and wherever they stand in the cast", () => {
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const at = (x: number) => ({ ...frame, position: { ...frame.position, x } });
  const rig = prepareBarRig({ actor: "a",
    skeleton: { id: "body", bones: [{ bone: "hips", parent: null, constraint: null, rest: Transform.identity() }] },
    sites: [{ name: "palmRight", bone: "hips", frame }],
  });
  const target = { type: "site", entity: "cup", site: "handle" } as const;
  function run(taken: number, flip: boolean) {
    const reach = { ...call("a", { timing: { phases: [{ name: "go", length: { type: "aimed", target: 0,
      reach: { type: "effector", limb: "rightArm", side: "right", target } } }] }, groups: { parts: [] } }, 2),
    entry: () => frame, bar: () => ({ rig, joints: [] }),
    facts: { measures: [], stations: [], targets: [{ id: "cup", site: "handle", fixed: false, frame: at(1) }] } };
    const take = call("b", { timing: { phases: [{ name: "take", length: 1 }] }, groups: { parts: [{ type: "gripOn",
      props: { side: "left", take: true, time: "start", target } }] } }, taken);
    return schedulePerformance(context, clock, ["a", "b"], flip ? [take, reach] : [reach, take], [],
      { performers: [{ id: "a" }, { id: "b" }], props: [{ id: "cup" }] });
  }
  for (const flip of [false, true]) {
    const free = run(3, flip);
    assert.ok(free.success);
    assert.ok(nclose(free.value.actions.find((row) => row.performer === "a")!.interval.end, 2 + 0.58574, 1e-14));
    // The hand of the other performer is not measured here, so the cup in it has no known place.
    assert.ok(!run(0, flip).success);
  }
});

test("toward side selection resolves a partner performer human site at entry", () => {
  const origin = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const partnerOrigin = { position: { x: 0, y: 0, z: 0.52 }, rotation: { x: 0, y: 1, z: 0, w: 0 } };
  const partnerRig = prepareBarRig({
    actor: "a",
    skeleton: { id: "a", bones: [{ bone: "hips", parent: null, constraint: null, rest: Transform.identity() }] },
    sites: [{ name: "palmRight", bone: "hips", frame: { position: { x: -0.3, y: 1.4, z: 0.2 }, rotation: origin.rotation } }],
  });
  const partnerBones = partnerRig.resolve!({ skeleton: "a", root: null, joints: [] });
  const base = call("b", {
    timing: { phases: [{ name: "react", length: 0.3, fixed: true }] },
    groups: {
      parts: [{
        type: "sided",
        by: { type: "toward", target: { type: "site", entity: "a", site: "palmRight" }, other: true },
        left: { type: "stand", props: {} },
        right: { type: "stand", props: {} },
      }],
    },
  }, 0);
  const react: IPerformanceCall = {
    ...base,
    index: 1,
    entry: () => origin,
    performerEntry: (id) => (id === "a" ? partnerOrigin : origin),
    performerBar: (id) => (id === "a" ? { rig: partnerRig, joints: [], bones: partnerBones } : undefined),
  };
  const result = schedulePerformance(context, clock, ["a", "b"], [react], []);
  assert.ok(result.success, JSON.stringify(result));
  assert.equal(result.value.actions.length, 1);
});

test("timed stepLocomote converts to a travel clock and scales duration for water and sand drag", () => {
  const origin = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const goal = { x: 0, y: 0, z: 4 };
  const facts: NonNullable<IPerformanceCall["facts"]> = {
    measures: [
      { actor: "a", name: "hipHeight", value: 0.93 },
      { actor: "a", name: "thigh", value: 0.43 },
      { actor: "a", name: "shank", value: 0.43 },
    ],
    stations: [],
  };
  function scheduleMedium(medium?: readonly ({ type: "water" | "sand"; depth: number })[]) {
    const base = call("a", {
      timing: {
        phases: [{
          name: "travel",
          length: { type: "operation", operation: { type: "input", name: "terrain" } },
          event: false,
          fixed: true,
        }],
        names: { end: "arrived" },
      },
      operands: {
        terrain: {
          type: "stepLocomote",
          props: {
            mode: "walk",
            start: "start",
            end: "end",
            path: [goal],
            ...(medium ? { medium } : {}),
          },
        },
      },
    }, 0);
    const walk: IPerformanceCall = {
      ...base,
      facts,
      program: {
        ...base.program,
        commands: [{
          type: "compose",
          id: "play",
          input: "actor",
          law: {
            type: "human",
            timing: { type: "input" },
            base: { type: "input", operation: "stepLocomote", name: "terrain" },
            parts: [],
            policy: { decisive: "arrived" },
          },
        }],
      },
      stance: (_, root) => standWalker(root),
      entry: () => origin,
    };
    const result = schedulePerformance(context, clock, ["a"], [walk], []);
    assert.ok(result.success, JSON.stringify(result));
    const human = result.value.humans?.[0];
    assert.ok(human);
    assert.equal(human.parts[0]?.type, "travel");
    assert.ok(human.travel);
    assert.equal(human.row.interval.end, human.travel.seconds);
    assert.equal(human.row.instants.find((i) => i.name === "arrived")?.filmSecond, human.travel.seconds);
    assert.ok(Math.abs(human.travel.exit.position.z - goal.z) < 1e-6);
    return human.travel.seconds;
  }
  const firm = scheduleMedium();
  const sand = scheduleMedium([{ type: "sand", depth: 0.05 }]);
  const water = scheduleMedium([{ type: "water", depth: 0.2 }]);
  assert.ok(firm > 0 && firm < sand && sand < water, `${firm} < ${sand} < ${water}`);
});

test("placeAction admits spawn-seated astride rides on one carrier while rejecting mismatched footrests", () => {
  function rideCall(
    posture: "seat" | "astride",
    rightEntity: string,
    id: string,
    at: number,
  ): IPerformanceCall {
    const base = call("a", {
      timing: { phases: [{ name: "riding", length: 2, fixed: true }] },
      operands: {
        seat: {
          type: "ride",
          props: {
            site: { type: "site", entity: "horse", site: "seat" },
            posture,
            share: 0,
            feet: {
              left: { type: "site", entity: "horse", site: "leftStirrup" },
              right: { type: "site", entity: rightEntity, site: "rightStirrup" },
            },
          },
        },
      },
    }, at);
    return {
      ...base,
      action: { ...base.action, id },
      program: {
        ...base.program,
        commands: [{
          type: "compose", id: "play", input: "actor",
          law: {
            type: "human",
            timing: { type: "input" },
            base: { type: "input", operation: "ride", name: "seat" },
            parts: [],
            policy: {},
          },
        }],
      },
    };
  }
  const astride = schedulePerformance(context, clock, ["a"], [rideCall("astride", "horse", "ride0", 0)], []);
  assert.ok(astride.success, JSON.stringify(astride));
  assert.equal(astride.value.humans?.[0]?.row.entryBase, "seated");

  const mismatched = schedulePerformance(context, clock, ["a"], [rideCall("astride", "other", "ride1", 0)], []);
  assert.ok(mismatched.success, JSON.stringify(mismatched));
  assert.equal(mismatched.value.humans?.[0]?.row.entryBase, "standing");
});

test("preparePropSites registers footrests and handholds for stationary seat props and prepareSubject registers them on spawn-seated mount performers", () => {
  const zero = { x: 0, y: 0, z: 0 };
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  const frame = { position: zero, rotation };
  const horseAffordances = [
    {
      id: "seat",
      kind: "seat" as const,
      depth: 0.45,
      extent: null,
      footrests: { left: "leftStirrup", right: "rightStirrup" },
      handholds: { left: "leftRein" },
      frame: Transform.of({ x: 0, y: 1.4, z: 0 }, rotation),
    },
    { id: "leftStirrup", kind: "surface" as const, extent: null, frame: Transform.of({ x: 0.25, y: 0.72, z: 0 }, rotation) },
    { id: "rightStirrup", kind: "surface" as const, extent: null, frame: Transform.of({ x: -0.25, y: 0.72, z: 0 }, rotation) },
    { id: "leftRein", kind: "handle" as const, symmetry: "round" as const, extent: null, frame: Transform.of({ x: 0.12, y: 1.5, z: 0.3 }, rotation) },
  ];
  const boxAffordances = [
    { id: "handle", kind: "handle" as const, extent: null, frame: Transform.of({ x: 0, y: 0.2, z: 0 }, rotation) },
  ];
  const request = {
    model: {
      product(source: { id: string }, req: { type: string }) {
        if (req.type === "affordances") {
          return {
            success: true,
            value: source.id === "box-model" ? boxAffordances : horseAffordances,
          };
        }
        return { success: false, value: null, errors: [] };
      },
      prepare(_source: unknown, _req: { sites?: readonly string[] }) {
        const siteMap = new Map(horseAffordances.map((a) => [a.id, a.frame]));
        return {
          success: true,
          value: {
            joints: [],
            read(query: { type: string; id: string }) {
              const found = siteMap.get(query.id);
              return found ? { success: true, value: { frame: found } } : { success: false, value: null, errors: [] };
            },
          },
        };
      },
    },
  } as unknown as IAutoMovieCompilerRequest;

  const horseProp = {
    id: "horse",
    points: {},
    frame,
    subject: { type: "reference" as const, target: "model" as const, id: "horse-model" },
  };
  const takenHorseProp = {
    id: "taken-horse",
    points: {},
    frame,
    subject: { type: "reference" as const, target: "model" as const, id: "horse-model" },
  };
  const boxProp = {
    id: "box",
    points: {},
    frame,
    subject: { type: "reference" as const, target: "model" as const, id: "box-model" },
  };
  const rideAction: IHumanAction = {
    row: {
      performer: "rid",
      action: "ride",
      program: "rideSeated",
      occurrence: { root: "ride", path: ["ride"], iterations: [] },
      entry: 0,
      interval: { start: 0, end: 2 },
      overlay: null,
      entryBase: "seated",
      exitBase: "seated",
      role: null,
      decisive: null,
      requested: undefined,
      defaults: [],
      variations: [],
      instants: [{ name: "start", filmSecond: 0 }, { name: "end", filmSecond: 2 }],
      events: [],
    },
    parts: [
      {
        type: "ride",
        props: {
          site: { type: "site", entity: "mount", site: "seat" },
          posture: "astride",
          share: 0,
        },
      },
      {
        type: "gripOn",
        props: {
          side: "left",
          take: true,
          time: "start",
          target: { type: "site", entity: "taken-horse", site: "leftRein" },
        },
      },
    ],
  };
  const snapshot: IPerformanceSnapshot = {
    selection: { target: "performance", id: "ride-test" },
    timing: {
      interval: { start: 0, end: 2 },
      calls: [],
      performers: ["mount", "rid"],
      actions: [rideAction.row],
      cues: [],
      interactions: [],
      events: [],
      tracks: [],
      humans: [rideAction],
    },
    performers: [{
      id: "mount",
      source: {
        type: "spawn",
        subject: { type: "reference", target: "model", id: "horse-model" },
        frame,
      },
    }],
    props: [horseProp, takenHorseProp, boxProp],
    environment: undefined,
    simulations: [],
    groupContacts: [],
    forces: [],
  };

  const propSites = preparePropSites(request, snapshot);
  assert.ok(propSites.success, JSON.stringify(propSites));
  const horseStations = propSites.value.seatStations?.get("horse");
  assert.ok(horseStations?.has("seat"));
  assert.ok(horseStations?.has("leftStirrup"));
  assert.ok(horseStations?.has("rightStirrup"));
  assert.ok(horseStations?.has("leftRein"));
  assert.equal(propSites.value.seatStations?.has("taken-horse"), false);
  assert.equal(propSites.value.seatStations?.has("box"), false);

  const subject = prepareSubject(request, snapshot, snapshot.performers[0]!, {}, [], false);
  assert.ok(subject.success, JSON.stringify(subject));
  const registered = new Set(subject.value.subject.frames.map((f) => f.path[0]));
  assert.ok(registered.has("seat"));
  assert.ok(registered.has("leftStirrup"));
  assert.ok(registered.has("rightStirrup"));
  assert.ok(registered.has("leftRein"));
  assert.equal(subject.value.rig?.saddleDepths?.get("seat"), 0.45);
});

test("ranged proportional factors settle at the performer's skill while default factors stay as declared", () => {
  const { settle } = prepareQuantities({ performer: "hero", action: "act",
    occurrence: { root: "act", path: [], iterations: [] }, performers: [{ id: "hero" }] }, { type: "level", level: "trained" });
  const varied = {
    type: "proportional" as const,
    of: { type: "site" as const, entity: "drum", site: "head" },
    y: {
      metres: 1,
      factor: {
        type: "range" as const,
        range: {
          key: "instrument.test.height",
          novice: 0.12,
          elite: 0.2,
          unit: "m" as const,
          source: { type: "provisional" as const, missing: "test" },
        },
      },
    },
  };
  const settled: Omit<typeof varied, "y"> & { y: { metres: number; factor?: unknown } } = settleQuantities(varied, settle);
  assert.equal(settled.y.factor, undefined);
  assert.ok(settled.y.metres > 0.12 && settled.y.metres < 0.2);

  const unboundDefault = {
    type: "proportional" as const,
    of: { type: "site" as const, entity: "quiver", site: "mouth" },
    y: { metres: 1, factor: { type: "default" as const, key: "lift.height" } },
  };
  const kept = settleQuantities(unboundDefault, settle);
  assert.equal(kept, unboundDefault);
  assert.deepEqual(kept.y?.factor, { type: "default", key: "lift.height" });
});
