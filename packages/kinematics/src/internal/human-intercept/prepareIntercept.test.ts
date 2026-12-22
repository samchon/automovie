import { nclose, qclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieBone,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanPartIntercept as Intercept,
  IAutoMovieMotionPropLaunch as Launch,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { release } from "../audit/release";
import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareGoalFits } from "../human-action/prepareGoalFits";
import type { IInstantWait } from "../performance/IInstantWait";
import type { IPerformanceCall } from "../performance/IPerformanceCall";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { bindKinematicReader } from "../performance/bindKinematicReader";
import { instantWaits } from "../performance/instantWaits";
import { interceptPrefix } from "../performance/interceptPrefix";
import { prepareRootTracks } from "../performance/prepareRootTracks";
import { registerPhaseClock } from "../performance/registerPhaseClock";
import { retainedPropsOf } from "../performance/retainedProps";
import { selectWindow } from "../performance/selectWindow";
import { schedulePerformance } from "../performance/schedulePerformance";
import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import { rigSite, type IRig } from "../performance/retainedRigs";
import { prepareTrajectory } from "../projectile-flight/prepareTrajectory";
import type { IInterceptBinding } from "./IInterceptBinding";
import { interceptClock } from "./interceptClock";
import { interceptRequest } from "./interceptRequest";
import { prepareIntercept } from "./prepareIntercept";

const origin: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
const turn: Frame["rotation"] = { x: 0, y: 1, z: 0, w: 0 };
const launch: Launch = {
  prop: "ball", time: 0.25, point: { x: 0, y: 1, z: 1 }, rotation: turn,
  velocity: { x: 0, y: Gravity.STANDARD / 4, z: 2 },
  sphere: { radius: 0.125, centre: { x: 0, y: 0, z: 0.25 } },
};
const event: Reader.IInteraction = {
  id: "flight", kind: "release", source: "scriptedCue", filmSecond: 2, actor: "a", actionIndex: 1,
  object: "ball", target: null, point: launch.point, velocity: launch.velocity, occurrence: null,
  reaction: null, normal: null, force: null, impulse: null, exit: null,
};
const snapshot: IPerformanceSnapshot = {
  selection: { target: "performance", id: "catch" }, performers: [], environment: undefined,
  simulations: [], groupContacts: [], forces: [], props: [{ id: "ball", points: {}, frame: origin }],
  timing: {
    interval: { start: 0, end: 3 }, performers: ["a", "b"], tracks: [], cues: [], events: [], interactions: [],
    actions: [], calls: [{ index: 0, ordinal: 1, action: "delivery" }],
  },
};
const plane: Intercept.ICrossing = { type: "crossing", point: { x: 3, y: 5, z: 1.75 } };
const part: Intercept = { type: "intercept", props: {
  prop: "ball", against: { performer: "a", action: "delivery" }, receiver: { type: "palms" },
  start: "start", time: "contact", end: "end", after: plane,
} };

function call(operand: Intercept, give: number = 0.125, name: string = "receive", approach?: number): IPerformanceCall {
  return {
    performer: "b", index: 1, ordinal: 0,
    program: {
      id: "receiveBall", outputs: ["body"], children: [[]], parameters: [{ type: "human", name: "actor" }],
      commands: [{ type: "compose", input: "actor", id: "body", law: {
        type: "human", timing: { type: "input" }, base: { type: "entered", props: {} },
        parts: [{ type: "input", operation: "intercept", name: "receive", over: ["base"] }],
        policy: { decisive: "contact" },
      } }],
    },
    action: { id: "catch", program: { type: "reference", target: "program", id: "receiveBall" }, bindings: [{
      type: "human", name: "actor", performer: "b", binding: {
        timing: { phases: [
          { name: "approach", fixed: true, event: false,
            length: approach ?? { type: "operation", operation: { type: "input", name }, end: "caught" } },
          { name: "contact", fixed: true, length: give },
        ], names: { end: "held" } },
        operands: { receive: operand },
      },
    }] },
  };
}

function bind(operand: Intercept = part): IInterceptBinding {
  const request = interceptRequest(call(operand), 1.75);
  assert.ok(request.success && request.value);
  const result = interceptClock(event, launch, request.value);
  assert.ok(result.success);
  return { ...request.value, clock: result.value, terminal: 3 };
}

function receiver(): IRig {
  function bone(bone: IAutoMovieBone["bone"], parent: IAutoMovieBone["parent"], x: number): IAutoMovieBone {
    return { bone, parent, rest: { ...Transform.identity(), translation: { x, y: 0, z: 0 } }, constraint: null };
  }
  const skeleton: IAutoMovieSkeleton = { id: "receiver", bones: [
    bone("hips", null, 0),
    bone("leftUpperArm", "hips", 0.25), bone("leftLowerArm", "leftUpperArm", 0.375),
    bone("leftHand", "leftLowerArm", 0.375),
    bone("rightUpperArm", "hips", -0.25), bone("rightLowerArm", "rightUpperArm", -0.375),
    bone("rightHand", "rightLowerArm", -0.375),
  ] };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const palm: Frame = { position: { x: 0, y: 0.03125, z: 0 }, rotation: Q.identity() };
  return {
    skeleton, resolve: (pose) => K.indexResolvedBones(resolve(pose)),
    parents: new Map(skeleton.bones.map(({ bone, parent }) => [bone, parent])),
    sites: new Map([
      ["palmLeft", { bone: "leftHand", frame: palm }], ["palmRight", { bone: "rightHand", frame: palm }],
      ["gripLeft", { bone: "leftHand", frame: origin }], ["gripRight", { bone: "rightHand", frame: origin }],
    ]),
  };
}

function prefix(end: number = 2.5, interactions: Reader.IInteraction[] = [event], custody: Reader.ICustody[] = [], z = 2.25) {
  const rig: IRig = receiver();
  const actor: Reader.ISubject = {
    id: "b", root: { position: { x: 0, y: 1, z }, rotation: turn },
    bones: rig.resolve!({ skeleton: "receiver", root: null, joints: [] }),
    motion: null, placement: null, frames: [], clinical: null, polygon: null, velocity: null,
    angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null, surfaces: [], bindings: [],
  };
  const trajectory = prepareTrajectory(launch, { body: null, sphere: launch.sphere }, event, 2.5);
  assert.ok(trajectory.success);
  const reads: Reader.IInstant[] = [];
  const reader = preparePerformanceReader({
    actions: [], cues: [], interactions, contacts: [], events: [], simulations: [], custody,
  }, { start: 0, end: 2.5 }, (instant) => {
    reads.push(instant);
    const { filmSecond, side } = instant;
    return { success: true, value: {
      filmSecond, performers: [actor], shapes: [], inHand: [], effects: [], groupContacts: [],
      flights: filmSecond === 2.5 && side === "left" ? [{ prop: "ball", state: trajectory.value.read(instant) }] : [],
    } };
  }, undefined, {
    declarations: snapshot.props, releases: new Map([[event.id, { launch, end }]]),
    sites: new Map([["ball", new Map([["grip", { ...origin, position: launch.sphere!.centre }]])]]),
  }, undefined, new Map([["b", rig]]));
  return { actor, rig, reader, reads };
}

test("a copied grouped clock reads exactly one matching receiver", () => {
  const context = { digest: (value: unknown) => JSON.stringify(value) };
  const placed = (operation: Intercept, group: Intercept[]): IPerformanceCall => ({
    ...call(part),
    program: {
      ...call(part).program,
      commands: [{ type: "compose", input: "actor", id: "body", law: {
        type: "human", timing: { type: "input" }, base: { type: "entered", props: {} },
        parts: [{ type: "inputs", name: "catches", over: ["base"] }], policy: {},
      } }],
    },
    action: { ...call(part).action, bindings: [{
      type: "human", name: "actor", performer: "b", binding: {
        timing: { phases: [
          { name: "approach", fixed: true, event: false, length: { type: "operation", operation, end: "caught" } },
          { name: "contact", fixed: true, length: 0.125 },
        ] },
        groups: { catches: group },
      },
    }] },
  });
  const cloned = structuredClone(part);
  const request = interceptRequest(placed(cloned, [part]), 1.75, context);
  assert.ok(request.success && request.value?.part === part);
  for (const group of [[], [part, part]])
    assert.equal(interceptRequest(placed(cloned, group), 1.75, context).success, false);
  for (const patch of [
    { after: 0.25 }, { prop: "another" }, { against: { performer: "a", action: "other" } },
    { receiver: { type: "grip", side: "right" } as const },
  ]) {
    const other: Intercept = { type: "intercept", props: { ...part.props, ...patch } };
    assert.equal(interceptRequest(placed(other, [part]), 1.75, context).success, false);
  }
});

test("a stop requires forward clearance and distinct free hands", () => {
  const late = prefix(2.5, [event], [], 1.625);
  const miss = prepareIntercept(snapshot, late.reader, bind());
  assert.ok(!miss.success && miss.errors[0]?.kind === "reach");
  const { reader } = prefix();
  for (const sides of [[], ["left", "left"]] as const) {
    const repeated = bind({ type: "intercept", props: { ...part.props, receiver: { type: "surface", sides } } });
    assert.equal(prepareIntercept(snapshot, reader, repeated).success, false);
  }
  const pocket = bind({ type: "intercept", props: { ...part.props, receiver: {
    type: "pocket", target: { type: "worn", prop: "missing", site: "pocket" }, side: "left",
  } } });
  assert.equal(prepareIntercept(snapshot, reader, pocket).success, false);
});

test("a rotated centre meets the plane at the incoming end, on the film clock of the receiver", () => {
  const { clock } = bind();
  const observed = release(prefix().reader, { interaction: event.id, crossing: plane.point });
  assert.ok(observed.success && observed.value.crossing !== undefined);
  assert.ok(nclose(observed.value.crossing, 0.5, 0));
  assert.ok(nclose(clock.caught, 2.5, 0));
  assert.ok(nclose(clock.approach, 0.75, 0));
  assert.ok(nclose(clock.secured, 2.625, 0));
  assert.equal(interceptRequest(call(part, 0), 1).success, false);
  assert.equal(interceptRequest(call(part, 1, "other"), 1).success, false);
  assert.equal(interceptRequest(call({ ...part, props: { ...part.props, time: "end" } }), 1).success, false);
  const request = bind();
  assert.equal(interceptClock(event, launch, { ...request, start: 2.5 }).success, false);
  for (const after of [undefined, -1, Number.MIN_VALUE, Infinity, { ...plane, point: origin.position }])
    assert.equal(interceptClock(event, launch, { ...request, part: { ...part, props: { ...part.props, after } } }).success, false);
  const vertical: Vector = { x: 0, y: 1, z: 0 };
  assert.equal(interceptClock({ ...event, velocity: vertical }, { ...launch, velocity: vertical }, request).success, false);
  assert.equal(interceptClock({ ...event, velocity: null }, launch, request).success, false);
});

test("refuse a crossing after a bounce, ambiguous or unrelated releases and competing custody before reading poses", () => {
  const request = bind();
  for (const { reader, reads } of [
    prefix(2.25), prefix(2.5, [event, event]), prefix(2.5, [{ ...event, actionIndex: 0 }]),
    prefix(2.5, [event], [{ prop: "ball", carrier: "a", site: "gripRight", bone: "rightHand",
      frame: origin, interval: { start: 2.25, end: 3 }, moving: false }]),
  ]) {
    assert.equal(prepareIntercept(snapshot, reader, request).success, false);
    assert.equal(reads.length, 0);
  }
});

test("both fitted palms keep opposite shell contacts under one continuous custody through rest", () => {
  const { reader, reads, rig, actor } = prefix();
  const result = prepareIntercept(snapshot, reader, bind());
  assert.ok(result.success);
  const { custody, arms, contacts, placed } = result.value;
  assert.ok(custody);
  assert.equal(custody.carrier, "b");
  assert.equal(custody.site, "palmLeft");
  assert.deepEqual(contacts.map((contact) => contact.region), ["palmLeft", "palmRight"]);
  assert.equal(placed("ball", { filmSecond: 2.5, side: "left" }), null);
  const fits = prepareGoalFits(arms, new Map([["b", rig]]), 3);
  assert.ok(fits.success);
  const fit = fits.value.get("b")!;
  const entry = fit({ filmSecond: 1.75 }, actor);
  assert.ok(entry.success && entry.value.limbs.length === 0);
  const approach = fit({ filmSecond: 2.125 }, actor);
  assert.ok(approach.success && approach.value.limbs.length === 2);
  for (const limb of approach.value.limbs)
    assert.ok(nclose(limb.actual.position.z, 2, 1e-12));
  // Metre-scale forward kinematics and two rigid frame products.
  const tolerance: number = 1e-12;
  for (const filmSecond of [3, 2.5, 2.625, 2.5625, 2.5]) {
    const instant: Reader.IInstant = { filmSecond };
    const fitted = fit(instant, actor);
    assert.ok(fitted.success && fitted.value.bones);
    const ball = placed("ball", instant)!;
    // The area under the linearly decreasing rate is a triangle. At
    // half-time the remaining triangle has a quarter of the original area.
    const share: number = filmSecond === 2.5 ? 0 : filmSecond === 2.5625 ? 0.75 : 1;
    const centre: Vector = { x: 0, y: 1 - share * Gravity.STANDARD / 64, z: 1.75 + share / 8 };
    assert.ok(vclose(ball.position, { ...centre, z: centre.z + 0.25 }, tolerance));
    for (const site of ["palmLeft", "palmRight"]) {
      const local = rigSite(rig, fitted.value.bones, site)!;
      const palm: Frame = Rigid.prepareCompose(actor.root)(local);
      const sign: number = site === "palmLeft" ? -1 : 1;
      assert.ok(vclose(palm.position, { ...centre, x: sign * 0.125 }, tolerance));
      assert.ok(vclose(Q.rotateVector(palm.rotation, { x: 0, y: 1, z: 0 }), { x: -sign, y: 0, z: 0 }, tolerance));
      if (site === custody.site)
        assert.ok(vclose(Rigid.prepareCompose(palm)(custody.frame).position, ball.position, tolerance));
    }
  }
  assert.deepEqual(reads, [{ filmSecond: 1.75 }, { filmSecond: 2.5, side: "left" }]);
});

test("a launch-relative delay closes only the stated grip on the oriented handle", () => {
  for (const side of ["left", "right"] as const) {
    const { reader, actor } = prefix();
    const request = bind({ ...part, props: { ...part.props, after: 0.5, receiver: { type: "grip", side } } });
    const result = prepareIntercept(snapshot, reader, request);
    assert.ok(result.success);
    const { arms, custody } = result.value;
    assert.equal(arms.length, 1);
    assert.ok(custody);
    assert.equal(custody.bone, side + "Hand");
    const goal = arms[0]!.at({ filmSecond: 2.5 }, actor);
    assert.ok(goal.success && goal.value);
    assert.ok(vclose(goal.value.point, { x: 0, y: 1, z: 1.75 }, 0));
  }
});

/** One hand throws the ball at two seconds, and the schedule places its catch in both palms of another performer. */
function delivery() {
  const { actor, rig } = prefix();
  const row: Reader.IAction = {
    performer: "a", action: "delivery", program: "serve", role: null, overlay: null,
    occurrence: { root: "serve", path: ["throw"], iterations: [] },
    entry: 1.75, entryBase: "standing", exitBase: "standing", defaults: [], variations: [],
    interval: { start: 1.75, end: 2 }, decisive: 2, requested: undefined,
    instants: [{ name: "go", filmSecond: 2 }], events: [],
  };
  const giver: Reader.ISubject = { ...actor, id: "a", root: origin,
    bones: K.indexResolvedBones([{ bone: "rightHand", localRotation: turn, worldRotation: turn,
      worldPosition: launch.point }]) };
  const hand: IRig = { parents: new Map([["rightHand", null]]),
    sites: new Map([["gripRight", { bone: "rightHand", frame: origin }]]) };
  const declared: IPerformanceSnapshot = {
    ...snapshot, releaseOnly: true,
    props: [{ id: "ball", points: {}, frame: origin, held: { subject: "a", side: "right", site: "handle" } }],
    timing: { ...snapshot.timing, interval: { start: 0, end: 2 }, actions: [row],
      humans: [{ row, parts: [{ type: "custodyLaunch", props: { time: "go", sides: ["right"], prop: "ball",
        aim: { type: "velocity", velocity: launch.velocity } } }] }] },
  };
  const source = {
    performers: [giver, actor], rigs: new Map([["a", hand], ["b", rig]]),
    plans: [prepareRootTracks(giver, [], [], snapshot.timing.interval, [], hand),
      prepareRootTracks(actor, [], [], snapshot.timing.interval, [], rig)],
    pending: new Set<IHumanAction.Part>(), simulations: [], recording: false, domains: false,
    props: { declarations: declared.props, sites: new Map([["ball", new Map([["handle", origin]])]]),
      bodies: new Map([["ball", { body: null, sphere: launch.sphere }]]) },
  };
  const first = bindKinematicReader(declared, { performers: ["a"] }, source);
  assert.ok(first.success);
  const release = first.value.interactions[0]!;
  const fact = retainedPropsOf(first.value)!.releases!.get(release.id)!;
  assert.equal(release.filmSecond, 2);
  const context: Context = {
    member: () => undefined, index: () => [], untracked: () => assert.fail(), size: () => assert.fail(),
    digest: (value) => JSON.stringify(value), service: (_name, fn, input) => fn(input),
  };
  const receiver = call(part);
  const clock = registerPhaseClock({ register: (definition) => definition.execute });
  const schedule = schedulePerformance(context, clock, ["a", "b"], [{
    ...receiver, action: { ...receiver.action, at: 1.75 },
    facts: { stations: [], measures: [], releases: [{ action: "delivery", event: release, launch: fact.launch }] },
  }], []);
  assert.ok(schedule.success);
  assert.deepEqual(schedule.value.waits, []);
  return { rig, row, declared, source, context, clock, catchRow: schedule.value.humans![0]! };
}

test("the actual release clocks one receiver and transfers the ball at the right limit", () => {
  const { rig, row, declared, source, context, clock, catchRow } = delivery();
  assert.equal(catchRow.row.decisive, 2.5);
  assert.equal(catchRow.row.interval.end, 2.625);
  assert.deepEqual(catchRow.row.instants.filter((i) => ["caught", "secured", "held"].includes(i.name))
    .map((i) => i.filmSecond), [2.5, 2.625, 2.625]);
  const settled: Reader.IAction = { ...catchRow.row, action: "rest", entry: 2.625,
    interval: { start: 2.625, end: 3 }, instants: [], events: [], decisive: 2.625 };
  const full: IPerformanceSnapshot = { ...declared, releaseOnly: false,
    timing: { ...snapshot.timing, actions: [row, catchRow.row, settled, { ...settled, overlay: "gesture" }], humans: [...declared.timing.humans!, catchRow] } };
  const ready = bindKinematicReader(full, { performers: ["b"], keypoints: ["b"] }, source);
  assert.ok(ready.success);
  // A fielding stance already owns a contact phase. It can be placed
  // without reading any flight, but must agree with the actual launch.
  for (const after of [0.5, 0.625]) {
    const fixed = call({ ...part, props: { ...part.props, after } }, 0.125, "receive", 0.75);
    const placed = schedulePerformance(context, clock, ["a", "b"], [{
      ...fixed, action: { ...fixed.action, at: 1.75 },
    }], []);
    assert.ok(placed.success);
    const reception = placed.value.humans![0]!;
    assert.equal(reception.intercept?.clock.caught, 2.5);
    const result = bindKinematicReader({ ...full, timing: { ...full.timing,
      humans: [...declared.timing.humans!, reception] } }, { performers: ["b"], keypoints: ["b"] }, source);
    assert.equal(result.success, after === 0.5);
    if (result.success) assert.deepEqual(result.value.prop("ball", { filmSecond: 2.5 }),
      ready.value.prop("ball", { filmSecond: 2.5 }));
    else assert.equal(result.errors[0]!.kind, "timing");
  }
  const stop: Intercept = { type: "intercept", props: {
    ...part.props, receiver: { type: "surface", sides: ["left", "right"] },
  } };
  const open = bindKinematicReader({ ...full, timing: { ...full.timing, humans: [
    ...declared.timing.humans!, { ...catchRow, parts: [stop], intercept: { ...catchRow.intercept!, part: stop } },
  ] } }, { performers: ["b"], keypoints: ["b"] }, source);
  assert.ok(open.success);
  assert.equal(open.value.custody.some((hold) => hold.carrier === "b"), false);
  assert.deepEqual(open.value.contacts.filter((contact) => contact.performer === "b")
    .map(({ kind, start, end }) => [kind, start, end]), [["bear", 2.5, 2.625], ["bear", 2.5, 2.625]]);
  const rest = open.value.prop("ball", { filmSecond: 2.625, side: "left" });
  const drop = open.value.prop("ball", { filmSecond: 2.625, side: "right" });
  const falling = open.value.prop("ball", { filmSecond: 2.75 });
  assert.ok(rest.success && drop.success && falling.success);
  assert.deepEqual(drop.value, rest.value);
  assert.ok(vclose(falling.value.position, { ...rest.value.position,
    y: rest.value.position.y - Gravity.STANDARD / 128 }, 1e-12));
  // A crossing clock requires constant horizontal velocity. The same
  // declared delay can instead consume the drag-aware incoming state.
  const medium = { ...source, props: { ...source.props, bodies: new Map([["ball", {
    sphere: launch.sphere, body: {
      mass: 1, centerOfMass: launch.sphere!.centre, drag: { coefficient: 1, area: 0.01 },
    },
  }]]) } };
  const demand = { performers: ["b"], keypoints: ["b"] };
  const prefixWithDrag = bindKinematicReader(declared, { performers: ["a"] }, medium);
  assert.ok(prefixWithDrag.success);
  const crossing = bindKinematicReader(full, demand, medium);
  assert.ok(!crossing.success);
  assert.equal(crossing.errors[0]!.producer, "motion.intercept");
  const timed = { ...catchRow, intercept: { ...catchRow.intercept!,
    part: { ...part, props: { ...part.props, after: 0.5 } },
  } };
  const delayed = bindKinematicReader({ ...full, timing: {
    ...full.timing, humans: [...declared.timing.humans!, timed],
  } }, demand, medium);
  assert.ok(delayed.success);
  const incoming = delayed.value.read({ filmSecond: 2.5, side: "left" });
  assert.ok(incoming.success);
  assert.ok(incoming.value.flights[0]!.state.position.z < 2);
  const caught = delayed.value.read({ filmSecond: 2.5, side: "right" });
  assert.ok(caught.success && caught.value.flights.length === 0);
  // The catch was placed for the first throw. The hands go to the ball of the
  // throw that is really made, wherever it is at the stated delay.
  const higher: Vector = { ...launch.velocity, y: launch.velocity.y + 1 / 16 };
  const later = bindKinematicReader({ ...full, timing: { ...full.timing, humans: [{ row, parts: [{ type: "custodyLaunch",
    props: { time: "go", sides: ["right"], prop: "ball", aim: { type: "velocity", velocity: higher } } }] }, timed] } }, demand, source);
  assert.ok(later.success);
  const flying = later.value.read({ filmSecond: 2.5, side: "left" });
  const taken = later.value.read({ filmSecond: 2.5, side: "right" });
  const held = later.value.prop("ball", { filmSecond: 2.5, side: "right" });
  assert.ok(flying.success && taken.success && held.success);
  assert.ok(vclose(flying.value.flights[0]!.state.position, { x: 0, y: 1 + 1 / 32, z: 2 }, 1e-12));
  assert.ok(vclose(held.value.position, flying.value.flights[0]!.state.position, 1e-12));
  const catcher = taken.value.performers[0]!;
  for (const [site, x] of [["palmLeft", -0.125], ["palmRight", 0.125]] as const) {
    const palm = Rigid.prepareCompose(catcher.root)(rigSite(rig, catcher.bones!, site)!);
    assert.ok(vclose(palm.position, { x, y: 1 + 1 / 32, z: 1.75 }, 1e-12));
  }
  // A catch at a stated plane goes to the crossing of the throw that is really
  // made. One is faster, the other is a lob that falls steeper than it crosses.
  function thrown(velocity: Vector, waits: readonly IInstantWait[] = [], ...others: Reader.IAction[]) {
    return bindKinematicReader({ ...full, timing: { ...full.timing, waits, actions: [...full.timing.actions, ...others],
      humans: [{ row, parts: [{ type: "custodyLaunch",
        props: { time: "go", sides: ["right"], prop: "ball", aim: { type: "velocity", velocity } } }] }, catchRow] } }, demand, source);
  }
  for (const [across, fallen] of [[2.5, 0], [1.75, 0.25]] as const) {
    const seconds: number = 1 / across;
    const velocity: Vector = { x: 0, y: Gravity.STANDARD * seconds / 2 - fallen / seconds, z: across };
    const met = thrown(velocity);
    assert.ok(met.success, met.success ? undefined : JSON.stringify(met.errors));
    const catching = met.value.actions.find((item) => item.action === "catch")!;
    const caught: number = catching.decisive!;
    assert.ok(nclose(caught, 2 + seconds, 1e-12));
    assert.deepEqual(catching.instants.filter((i) => ["caught", "secured", "held"].includes(i.name)).map((i) => i.filmSecond),
      [caught, 2.625, 2.625]);
    assert.equal(met.value.custody.find((hold) => hold.carrier === "b")!.interval.start, caught);
    const arriving = met.value.read({ filmSecond: caught, side: "left" });
    const holding = met.value.read({ filmSecond: caught, side: "right" });
    assert.ok(arriving.success && holding.success && holding.value.flights.length === 0);
    const { position, rotation } = arriving.value.flights[0]!.state;
    const centre: Vector = Rigid.preparePoint({ position, rotation: rotation! })(launch.sphere!.centre);
    assert.ok(vclose(centre, { x: 0, y: 1 - fallen, z: 1.75 }, 1e-12));
    const taker = holding.value.performers[0]!;
    for (const [site, x] of [["palmLeft", -0.125], ["palmRight", 0.125]] as const)
      assert.ok(vclose(Rigid.prepareCompose(taker.root)(rigSite(rig, taker.bones!, site)!).position, { ...centre, x }, 1e-12));
    // What takes its time from the placed meeting would now miss it, at any
    // offset. The same second stated by itself keeps its place.
    for (const [name, offset, stands] of [
      ["caught", 0, false], ["contact", 0.2, false], [null, 0.2, false], ["secured", -0.125, true], [undefined, 0, true],
    ] as const) {
      const start: number = (name === "secured" ? 2.625 : 2.5) + offset;
      const waits = name === undefined ? [] : instantWaits("cheer", { type: "instant", performer: "b", anchor: "catch", name, offset });
      const cheer = thrown(velocity, waits, { ...settled, performer: "a", action: "cheer", entry: start, interval: { start, end: 3 } });
      assert.equal(cheer.success, stands);
      if (!cheer.success) assert.deepEqual([cheer.errors[0]!.kind, cheer.errors[0]!.value], ["conflict", "cheer"]);
    }
  }
  const reader = ready.value;
  assert.deepEqual(reader.custody.map(({ carrier, interval }) => [carrier, interval.start, interval.end]),
    [["a", 0, 2], ["b", 2.5, 3]]);
  for (const part of ["leftHand", "rightHand"]) {
    const windows = reader.contacts.filter((c) => c.performer === "b" && c.part === part);
    assert.deepEqual(windows.map((c) => [c.action, c.start, c.end]),
      [["catch", 2.5, 2.625], ["rest", 2.625, 3]]);
  }
  for (const side of ["right", "left", "right"] as const) {
    const instant = { filmSecond: 2.5, side };
    const state = reader.read(instant);
    assert.ok(state.success);
    assert.equal(state.value.flights.length, side === "left" ? 1 : 0);
    const ball = reader.prop("ball", instant);
    // Rigid composition and IK roundoff for a metre-scale shoulder and wrist.
    assert.ok(ball.success && vclose(ball.value.position, { x: 0, y: 1, z: 2 }, 1e-12));
  }
  const projected = selectWindow(reader, { performers: [], interval: { start: 2.375, end: 2.875 } });
  assert.ok(projected.success);
  const views: readonly Reader[] = [reader, projected.value];
  const grip = reader.custody[1]!;
  assert.equal(grip.site, "palmLeft");
  for (const instant of [
    { filmSecond: 2.5, side: "right" }, { filmSecond: 2.625, side: "left" },
    { filmSecond: 2.625, side: "right" }, { filmSecond: 2.75, side: "right" },
  ] as const) {
    const displayed = reader.read(instant);
    assert.ok(displayed.success);
    const owner = displayed.value.performers[0]!;
    assert.ok(owner.bones);
    const palm = Rigid.prepareCompose(owner.root)(rigSite(rig, owner.bones, grip.site)!);
    const expected = Rigid.prepareCompose(palm)(grip.frame);
    for (const view of views) {
      const sample = view.read(instant);
      assert.ok(sample.success);
      assert.equal(sample.value.inHand.length, 1);
      const contact = view.contacts[sample.value.inHand[0]!.contact]!;
      assert.equal(contact.action, instant.filmSecond < 2.625 || instant.side === "left" ? "catch" : "rest");
      assert.equal(contact.region, grip.site);
      assert.equal(contact.part, grip.bone);
      assert.deepEqual(view.prop("ball", instant).value, expected);
    }
  }
  const changed = { ...source, props: { ...source.props, bodies: new Map([["ball",
    { body: null, sphere: { ...launch.sphere!, radius: 0.25 } }]]) } };
  assert.equal(bindKinematicReader(full, {}, changed).success, false);
});

test("a ball is caught in both palms, carried between them and thrown on without a gap or a turn", () => {
  const { rig, row, declared, source, catchRow } = delivery();
  const velocity: Vector = { x: 0, y: 1, z: -2 };
  /** @param out How far the left palm is to stay from the ball. @param turned Degrees by which it turns on the ball at the throw. */
  function pass(out: number = 0, turned: number = 0) {
    const arm = (side: "left" | "right"): IHumanAction.Part => {
      const x: number = side === "left" ? -1 : 1;
      const goal = (y: number, z: number, about: number) => ({
        effector: { type: "hand" as const, side },
        target: { type: "world" as const, transform: {
          position: { x: x * launch.sphere!.radius - (side === "left" ? out : 0), y, z },
          rotation: Q.multiply(Q.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90 * x), Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(about)),
        } },
      });
      return { type: "reachArm", props: { side, back: "end", stages: [
        { type: "goal", start: "ready", goal: goal(0.875, 1.9375, 0) },
        { type: "goal", start: "go", goal: goal(1.0625, 1.8125, side === "left" ? turned : 0) },
      ] } };
    };
    const arms: IHumanAction.Part[] = [arm("left"), arm("right")];
    const thrower: IHumanAction = {
      row: { ...catchRow.row, action: "pass", entry: 2.625, interval: { start: 2.625, end: 3 }, events: [], decisive: 2.875,
        instants: [{ name: "ready", filmSecond: 2.75 }, { name: "go", filmSecond: 2.875 }, { name: "end", filmSecond: 3 }] },
      parts: [...arms, { type: "custodyLaunch", props: {
        time: "go", sides: ["left", "right"], prop: "ball", holding: true, aim: { type: "velocity", velocity } } }],
    };
    return bindKinematicReader({ ...declared, releaseOnly: false, timing: { ...snapshot.timing,
      actions: [row, catchRow.row, thrower.row], humans: [...declared.timing.humans!, catchRow, thrower],
    } }, { performers: ["b"], keypoints: ["b"] }, { ...source, pending: new Set(arms) });
  }
  const played = pass();
  assert.ok(played.success, played.success ? undefined : JSON.stringify(played.errors));
  const reader = played.value;
  assert.deepEqual(reader.custody.map(({ carrier, interval }) => [carrier, interval.start, interval.end]),
    [["a", 0, 2], ["b", 2.5, 2.875]]);
  /** The ball, and its centre seen from each palm. */
  function grip(instant: Reader.IInstant) {
    const sample = reader.read(instant);
    const ball = reader.prop("ball", instant);
    assert.ok(sample.success && ball.success);
    const [holder] = sample.value.performers;
    return { ball: ball.value, flights: sample.value.flights, centre: Rigid.preparePoint(ball.value)(launch.sphere!.centre),
      palms: ["palmLeft", "palmRight"].map((site) => {
        const palm: Frame = Rigid.prepareCompose(holder!.root)(rigSite(rig, holder!.bones!, site)!);
        return { palm, facing: Rigid.preparePoint(palm)({ x: 0, y: launch.sphere!.radius, z: 0 }) };
      }) };
  }
  // Metre-scale forward kinematics and rigid frame products.
  const tolerance: number = 1e-12;
  // Through the give, the carry to the first mark and the stroke, up to the release.
  const held = [
    { filmSecond: 2.5, side: "right" }, { filmSecond: 2.5625 }, { filmSecond: 2.625, side: "left" }, { filmSecond: 2.625, side: "right" },
    { filmSecond: 2.6875 }, { filmSecond: 2.75, side: "left" }, { filmSecond: 2.75, side: "right" }, { filmSecond: 2.8125 },
    { filmSecond: 2.875, side: "left" },
  ] as const;
  for (const instant of held) {
    const { ball, centre, palms, flights } = grip(instant);
    assert.equal(flights.length, 0);
    assert.ok(qclose(ball.rotation, turn, tolerance));
    for (const { facing } of palms) assert.ok(vclose(facing, centre, tolerance), JSON.stringify([instant, facing, centre]));
  }
  // The hands take the ball where it flies, and bring it to the places that the throw states.
  assert.ok(vclose(grip(held[0]).centre, { x: 0, y: 1, z: 1.75 }, tolerance));
  assert.ok(vclose(grip({ filmSecond: 2.75 }).centre, { x: 0, y: 0.875, z: 1.9375 }, tolerance));
  const before = grip({ filmSecond: 2.875, side: "left" }), after = grip({ filmSecond: 2.875, side: "right" });
  assert.ok(vclose(before.centre, { x: 0, y: 1.0625, z: 1.8125 }, tolerance));
  assert.ok(vclose(after.ball.position, before.ball.position, tolerance));
  assert.ok(vclose(after.flights[0]!.state.velocity, velocity, tolerance));
  for (const [i, { palm }] of after.palms.entries()) assert.ok(vclose(palm.position, before.palms[i]!.palm.position, tolerance));
  const flying = grip({ filmSecond: 3 });
  assert.ok(vclose(flying.ball.position, { x: 0, y: before.ball.position.y + 1 / 8 - Gravity.STANDARD / 128,
    z: before.ball.position.z - 1 / 4 }, tolerance));
  assert.ok(qclose(flying.ball.rotation, turn, tolerance));
  // A palm off the ball by a micrometre, or one that turns on it, would need another grip.
  for (const bad of [pass(1e-6), pass(1e-3), pass(0, 1)]) {
    assert.ok(!bad.success);
    assert.deepEqual([bad.errors[0]!.producer, bad.errors[0]!.kind], ["motion.intercept", "reach"]);
  }
});

test("release prefixes preserve call ordinals and refuse missing, ambiguous or recursive sources", () => {
  const receiver = call(part);
  const request = bind();
  const server = { ...receiver, index: 0, performer: "a", ordinal: 1,
    action: { ...receiver.action, id: "delivery" } };
  const list = { performers: ["a", "b"], cues: [], calls: [receiver, server] };
  const prefix = interceptPrefix(list, [request]);
  assert.ok(prefix.success);
  assert.deepEqual(prefix.value.calls, [server]);
  assert.equal(interceptPrefix({ ...list, calls: [receiver] }, [request]).success, false);
  assert.equal(interceptPrefix({ ...list, calls: [receiver, server, server] }, [request]).success, false);
  assert.equal(interceptPrefix(list, [{ ...request, performer: "a", action: "delivery" }]).success, false);
});

test("a return pass waits for the named incoming release on this ball", () => {
  const receiver = call(part);
  const first = bind();
  const second = { ...first, performer: "a", action: "return", part: { ...part,
    props: { ...part.props, against: { performer: "b", action: "pass" } } } };
  const server = { ...receiver, performer: "a", index: 0, action: { ...receiver.action, id: "delivery" } };
  const pass = { ...receiver, ordinal: 1, action: { ...receiver.action, id: "pass" } };
  const back = { ...server, ordinal: 1, action: { ...server.action, id: "return" } };
  const list = { performers: ["a", "b"], cues: [], calls: [server, back, receiver, pass] };
  const receipt = { action: "delivery", event, launch };
  const requests = [second, first];
  assert.deepEqual(interceptPrefix(list, requests)?.value?.calls, [server]);
  assert.deepEqual(interceptPrefix(list, requests, [
    { ...receipt, event: { ...event, object: "another" } },
  ]).value?.calls, [server]);
  assert.deepEqual(interceptPrefix(list, requests, [receipt]).value?.calls, [server, receiver, pass]);
});
