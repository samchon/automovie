import { nclose, qclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieBone,
  IAutoMovieHumanLimbGoal as Goal,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareGoalFits } from "../human-action/prepareGoalFits";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { motionFailure } from "../motion/motionFailure";
import { initialCustody } from "../performance/initialCustody";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IRetainedProps } from "../performance/retainedProps";
import type { IRig } from "../performance/retainedRigs";
import { prepareTrace } from "./prepareTrace";
import { prepareTraceRun } from "./prepareTraceRun";

type Stroke = Extract<IHumanAction.Part, { type: "traceAlong" }>["props"];

const zero: Vector = { x: 0, y: 0, z: 0 };
const origin: Frame = { position: zero, rotation: { ...zero, w: 1 } };
const sheet: Frame = { ...origin, position: { x: -0.4375, y: -0.15625, z: 0.5 } };
const ready: Vector = { ...zero, y: 0.03125 };
const turn: Vector = { ...zero, x: 0.03125 };
const last: Vector = { ...turn, z: 0.0625 };
const lifted: Vector = { ...last, y: 0.015625 };
const marks: readonly Vector[] = [ready, zero, turn, last, lifted];
const times: readonly string[] = ["start", "down", "corner", "up", "end"];
const write: Stroke = {
  start: "start", end: "end", effector: { type: "held", prop: "pen", site: "tip" },
  frame: { type: "site", entity: "paper", site: "face" }, path: { type: "polyline", points: marks },
  times, touch: ["down", "up"],
};
const row: Reader.IAction = {
  action: "stroke", program: "write", performer: "a", role: null, overlay: null,
  occurrence: { root: "stroke", path: [], iterations: [1] }, interval: { start: 2, end: 6 }, entry: 2,
  entryBase: "standing", exitBase: "standing", requested: undefined, variations: [], events: [], decisive: 3,
  instants: times.map((name, i) => ({ name, filmSecond: 2 + i })),
  defaults: [{ key: "contact.touch", unit: "m", overridden: false, value: 1 / 1024,
    source: { type: "derived", formula: "fixture measurement resolution", from: [] } }],
};
// Roundoff of metre-scale rigid products, Drake a09e1934 math/test/rigid_transform_test.cc:462-472.
const precision: number = 32 * Number.EPSILON;

function fixture() {
  function bone(name: IAutoMovieBone["bone"], parent: IAutoMovieBone["parent"], x: number, z: number): IAutoMovieBone {
    return { bone: name, parent, rest: { ...Transform.identity(), translation: { x, y: 0, z } }, constraint: null };
  }
  const skeleton: IAutoMovieSkeleton = { id: "arm", bones: [
    bone("rightUpperArm", null, 0, 0), bone("rightLowerArm", "rightUpperArm", -0.5, 0),
    bone("rightHand", "rightLowerArm", 0, 0.5),
  ] };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const rig: IRig = {
    skeleton, parents: new Map(skeleton.bones.map(({ bone, parent }) => [bone, parent])),
    resolve: (pose) => K.indexResolvedBones(resolve(pose)),
    sites: new Map([["gripRight", { bone: "rightHand", frame: { ...origin, position: { ...zero, x: 0.125 } } }]]),
  };
  const rigs = new Map([["a", rig]]);
  const actor: Reader.ISubject = {
    id: "a", root: origin, bones: rig.resolve!({ skeleton: "arm", root: null, joints: [] }),
    motion: null, placement: null, frames: [], clinical: null, polygon: null, velocity: null, angularVelocity: null,
    limbs: [], travel: [], layers: [], coverage: null, surfaces: [], bindings: [],
  };
  const props: IRetainedProps = {
    declarations: [
      { id: "pen", frame: origin, points: {}, held: { subject: "a", side: "right", site: "handle" } },
      { id: "paper", frame: sheet, points: {} },
    ],
    sites: new Map([
      ["pen", new Map([
        ["handle", { ...origin, position: { ...zero, x: 0.0625 } }],
        ["tip", { position: { ...zero, y: -0.125 }, rotation: { ...zero, x: 1, w: 0 } }],
      ])],
      ["paper", new Map([["face", origin]])],
    ]),
    carrier: (id, site) => id === "paper" && site === "face" ? sheet : undefined,
  };
  const interval = { start: 0, end: 6 };
  const initial = initialCustody(props, rigs, interval);
  assert.ok(initial.success);
  const hold: Reader.ICustody = initial.value[0]!;
  const entries: Reader.IInstant[] = [];
  const context: IGoalContext = {
    actors: new Set(["a"]), rigs, props, terminal: 6, driven: new Map(), custody: [hold],
    declarations: new Map(props.declarations.map((p) => [p.id, p])),
    base(_id, instant) {
      entries.push(instant);
      return actor;
    },
  };
  function prepare(stroke: Stroke = write, source: IGoalContext = context, action: Reader.IAction = row) {
    const part: IHumanAction.Part = { type: "traceAlong", props: stroke };
    const snapshot: IPerformanceSnapshot = {
      selection: { target: "performance", id: "work" }, environment: undefined, props: props.declarations,
      performers: [], groupContacts: [], forces: [], simulations: [],
      timing: { interval, performers: ["a"], actions: [action], humans: [{ row: action, parts: [part] }],
        calls: [], tracks: [], events: [], cues: [], interactions: [] },
    };
    return prepareTrace(snapshot, source);
  }
  function read(track: IGoalTrack, filmSecond: number): Goal {
    const goal = track.at({ filmSecond }, actor);
    assert.ok(goal.success && goal.value);
    return goal.value;
  }
  return { actor, context, entries, hold, prepare, read };
}

test("the fitted tip reaches paper only during the closed stroke and lifts with the same grip", () => {
  const { actor, context, entries, prepare } = fixture();
  const plan = prepare();
  assert.ok(plan.success);
  assert.equal(plan.value.contacts.length, 0);
  const fits = prepareGoalFits(plan.value.arms, context.rigs, 6);
  assert.ok(fits.success);
  const fit = fits.value.get("a")!;
  for (const [filmSecond, vertex] of [[6, lifted], [3, zero], [2, ready], [5, last], [4, turn],
    [4.5, { ...turn, z: 0.03125 }], [6, lifted]] as const) {
    const result = fit({ filmSecond }, actor);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    const limb = result.value.limbs[0]!;
    const actual = limb.contacts[0]!;
    assert.ok(vclose(Rigid.prepareLocalPoint(sheet)(actual.actual), vertex, 1 / 1024));
    if (filmSecond >= 3 && filmSecond <= 5) {
      assert.ok(actual.boundMetres !== null && nclose(actual.boundMetres, 1 / 1024, precision));
      assert.ok(actual.errorMetres <= actual.boundMetres);
    } else assert.equal(actual.boundMetres, null);
  }
  assert.deepEqual(entries, [{ filmSecond: 2, side: "left" }]);
});

test("paper motion carries the entered tip turn and a cut leaves the original vertex clock intact", () => {
  const { actor, context, hold, entries, prepare, read } = fixture();
  let binds: number = 0;
  const halfTurn = { ...zero, y: 1, w: 0 };
  const moved: Frame = { position: { ...zero, x: 0.125 }, rotation: halfTurn };
  const plan = prepare(write, {
    ...context,
    custody: [{ ...hold, get frame(): Frame { ++binds; return hold.frame; } }],
    props: { ...context.props, carrier: (_id, _site, time) => time.filmSecond < 4 ? sheet : moved },
  }, { ...row, interval: { start: 2, end: 4.5 } });
  assert.ok(plan.success);
  const track = plan.value.arms[0]!;
  const before: number = binds;
  for (const t of [4.5, 3, 4, 3.5, 4.5]) {
    const goal: Goal = read(track, t);
    assert.ok(goal.rotation && goal.contact && goal.touch);
    assert.ok(qclose(goal.rotation, t < 4 ? origin.rotation : halfTurn, precision));
    assert.ok(vclose(goal.contact, { x: 0.0625, y: -0.125, z: 0 }, precision));
    if (t === 4.5) {
      const point = Rigid.preparePoint({ position: goal.point, rotation: goal.rotation })(goal.contact);
      assert.ok(vclose(point, { x: 0.09375, y: 0, z: -0.03125 }, precision));
      assert.ok(vclose(Q.rotateVector(goal.rotation, goal.contact), { x: -0.0625, y: -0.125, z: 0 }, precision));
    }
  }
  assert.equal(track.at({ filmSecond: 5 }, actor).value, null);
  assert.equal(entries.length, 1);
  assert.equal(binds, before);
});

test("path speed and authored shares place the same corner at different seconds", () => {
  const { prepare, read } = fixture();
  const path = { type: "polyline" as const, points: [ready, { ...ready, x: 0.03125 },
    { ...ready, x: 0.03125, z: 0.09375 }] };
  for (const [ratios, second] of [[undefined, 3], [[0, 0.5, 1], 4]] as const) {
    const result = prepare({ ...write, path, times: undefined, touch: undefined, ratios });
    assert.ok(result.success);
    const corner = read(result.value.arms[0]!, second);
    assert.ok(vclose(corner.point, { x: -0.46875, y: 0, z: 0.5 }, precision));
    assert.equal(corner.touch, undefined);
  }
});

test("a full fixed contact starts at entry while the same free path makes no surface claim", () => {
  const { prepare, read } = fixture();
  const flat: Stroke = {
    ...write, frame: { type: "world", transform: { ...sheet, position: { ...sheet.position, y: -0.125 } } },
    path: { type: "polyline", points: [zero, turn, last] }, touch: undefined, times: undefined,
  };
  for (const contact of [undefined, { type: "fixed" }] as const) {
    const result = prepare({ ...flat, contact });
    assert.ok(result.success);
    for (const t of [2, 4, 6]) {
      const goal = read(result.value.arms[0]!, t);
      assert.equal(goal.touch, contact ? true : undefined);
      assert.equal(goal.limits?.length, contact ? 1 : undefined);
    }
  }
});

test("the paper's entry rotation is removed before following its live turn", () => {
  const { context, prepare, read } = fixture();
  const reverse: Frame = { ...sheet, rotation: { ...zero, y: 1, w: 0 } };
  const plan = prepare(write, {
    ...context, props: { ...context.props, carrier: (_id, _site, time) => time.filmSecond < 4 ? reverse : sheet },
  });
  assert.ok(plan.success);
  const track = plan.value.arms[0]!;
  const entry = read(track, 2);
  const moved = read(track, 4);
  assert.ok(entry.rotation && qclose(entry.rotation, origin.rotation, precision));
  assert.ok(moved.rotation && qclose(moved.rotation, reverse.rotation, precision));
});

test("an independently held needle supplies the frame while a self-driven path refuses", () => {
  const { prepare, context, hold, read } = fixture();
  const stroke: Stroke = { ...write, frame: { type: "held", prop: "needle" }, touch: undefined };
  const result = prepare(stroke, {
    ...context, custody: [hold, { ...hold, prop: "needle", site: "gripLeft", bone: "leftHand" }],
    props: { ...context.props, carrier: (id, site) => id === "needle" && site === undefined ? sheet : undefined },
  });
  assert.ok(result.success);
  assert.ok(vclose(read(result.value.arms[0]!, 4).point, { x: -0.46875, y: -0.03125, z: 0.5 }, precision));
  assert.ok(!prepare(stroke).success);
  const cycle = prepare({ ...stroke, frame: { type: "held", prop: "pen" } });
  assert.ok(!cycle.success && cycle.errors[0]!.kind === "conflict");
});

test("missing tips, grip changes, a moving grip and a discontinuous entry cannot drive the wrist", () => {
  const { prepare, context, hold } = fixture();
  const site = prepare({ ...write, effector: { type: "held", prop: "pen", site: "absent" } });
  assert.ok(!site.success && site.errors[0]!.segments.at(-1) === "site");
  const split = [{ ...hold, interval: { start: 0, end: 4 } }, { ...hold, interval: { start: 4, end: 6 } }];
  for (const custody of [[], split, [split[0]!], [{ ...hold, moving: true }]]) {
    const result = prepare(write, { ...context, custody });
    assert.ok(!result.success && result.value === null);
  }
  const jump = prepare({ ...write, frame: { type: "world", transform: origin } });
  assert.ok(!jump.success && jump.errors[0]!.kind === "contact");
});

test("a touch needs ordered placed anchors and cannot leave the plane between its ends", () => {
  const { prepare, read } = fixture();
  for (const touch of [["missing", "up"], ["up", "down"], ["down", "missing"]] as const) {
    const result = prepare({ ...write, touch });
    assert.ok(!result.success && result.errors[0]!.kind === "timing");
  }
  const beyond = prepare({ ...write, start: "down", touch: ["start", "up"] });
  assert.ok(!beyond.success && beyond.errors[0]!.segments.includes("touch"));
  const liftedCorner = prepare({ ...write, path: { type: "polyline", points: [ready, zero, ready, last, lifted] } });
  assert.ok(!liftedCorner.success && liftedCorner.errors[0]!.kind === "contact");
  const single = prepare({ ...write, touch: ["corner", "corner"] });
  assert.ok(single.success);
  assert.ok(read(single.value.arms[0]!, 4).touch);
  assert.equal(read(single.value.arms[0]!, 3).touch, undefined);
});

test("the placed path refuses collapsed, missing and competing vertex clocks", () => {
  const { prepare } = fixture();
  for (const invalid of [
    { times: ["start", "down", "down", "up", "end"] },
    { times: ["start", "down", "unknown", "up", "end"] },
    { times: ["start", "end"] },
    { ratios: [0, 0.25, 0.5, 0.75, 1] },
    { times: undefined, ratios: [0, 0.25, 0.25, 0.75, 1] },
  ]) assert.ok(!prepare({ ...write, ...invalid }).success);
});

function strokeRun(count: number) {
  const { actor, context, hold, entries } = fixture();
  const terminal = 2 + count * 4;
  const source: IGoalContext = {
    ...context, terminal, custody: [{ ...hold, interval: { start: 0, end: terminal } }],
  };
  const actions: IHumanAction[] = Array.from({ length: count }, (_, index) => {
    const entry = 2 + index * 4;
    return {
      row: {
        ...row, action: "paint" + index, entry, interval: { start: entry, end: entry + 4 },
        instants: times.map((name, i) => ({ name, filmSecond: entry + i })),
      },
      parts: [{ type: "traceAlong", props: {
        ...write, frame: { type: "world", transform: sheet },
        path: { type: "polyline", points: index % 2 ? [...marks].reverse() : marks },
      } }],
    };
  });
  const spans: IGoalTrack[] = [];
  const seams: Reader.IInstant[] = [];
  function bind(span: IGoalTrack): IGoalContext["base"] {
    spans.push(span);
    const fit = prepareGoalFits([span], source.rigs, terminal);
    assert.ok(fit.success);
    return (id, instant) => {
      seams.push(instant);
      const result = fit.value.get(id)!(instant, actor);
      if (!result.success) assert.fail(JSON.stringify(result.errors));
      return result.value;
    };
  }
  return { actions, source, bind, entries, spans, seams, actor };
}

test("a refused wrist fit keeps the original joint finding without a second pose read", () => {
  const { actions, source, entries, bind } = strokeRun(2);
  const failure = motionFailure("motion.fit", "range", 12, "an admitted angle",
    "The fitted joint exceeds its range.", ["rightArm", "rightHand", "abduction"]);
  let reads = 0;
  const result = prepareTraceRun(actions, source, bind, () => { ++reads; return failure; });
  assert.equal(result, failure);
  assert.equal(reads, 1);
  assert.equal(entries.length, 0);
});

test("consecutive strokes bind one incoming wrist and publish independent seekable tracks", () => {
  const { actions, source, bind, entries, spans, seams, actor } = strokeRun(32);
  const result = prepareTraceRun(actions, source, bind);
  assert.ok(result?.success);
  assert.equal(spans.length, 1);
  assert.deepEqual(entries, [{ filmSecond: 2, side: "left" }]);
  assert.deepEqual(seams, actions.slice(1).map(({ row }) => ({ filmSecond: row.entry, side: "left" })));
  assert.equal(result.value.arms.length, 32);
  const playback = prepareGoalFits(result.value.arms, source.rigs, source.terminal);
  assert.ok(playback.success);
  for (const index of [31, 0, 17, 1, 0]) {
    const placed = playback.value.get("a")!({ filmSecond: actions[index]!.row.entry, side: "right" }, actor);
    assert.ok(placed.success);
    const tip = Rigid.prepareLocalPoint(sheet)(placed.value.limbs[0]!.contacts[0]!.actual);
    assert.ok(vclose(tip, index % 2 ? lifted : ready, 1 / 1024));
  }
  assert.equal(seams.length, 31);
});

test("a discontinuous tool refuses at the offending stroke and an interrupted grip needs full binding", () => {
  const { actions, source, bind } = strokeRun(2);
  const second = actions[1]!;
  const repeated = { ...second, parts: actions[0]!.parts };
  const miss = prepareTraceRun([actions[0]!, repeated], source, bind);
  assert.ok(miss && !miss.success);
  assert.equal(miss.errors[0]!.kind, "contact");
  const hold = source.custody![0]!;
  assert.equal(prepareTraceRun(actions, { ...source, custody: [
    { ...hold, interval: { start: 0, end: 6 } }, { ...hold, interval: { start: 6, end: 10 } },
  ] }, () => assert.fail()), undefined);
  assert.equal(prepareTraceRun([actions[0]!, { ...second, parts: [{ type: "traceAlong", props: write }] }],
    source, () => assert.fail()), undefined);
});
