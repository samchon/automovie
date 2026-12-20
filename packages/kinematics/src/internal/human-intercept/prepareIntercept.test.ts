import { nclose, vclose } from "@automovie/config";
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
import { prepareGoalFits } from "../human-action/prepareGoalFits";
import type { IPerformanceCall } from "../performance/IPerformanceCall";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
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

function call(operand: Intercept, give: number = 0.125, name: string = "receive"): IPerformanceCall {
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
            length: { type: "operation", operation: { type: "input", name }, end: "caught" } },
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

function prefix(end: number = 2.5, interactions: Reader.IInteraction[] = [event], custody: Reader.ICustody[] = []) {
  const rig: IRig = receiver();
  const actor: Reader.ISubject = {
    id: "b", root: { position: { x: 0, y: 1, z: 2.25 }, rotation: turn },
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
    assert.equal(custody.bone, side + "Hand");
    const goal = arms[0]!.at({ filmSecond: 2.5 }, actor);
    assert.ok(goal.success && goal.value);
    assert.ok(vclose(goal.value.point, { x: 0, y: 1, z: 1.75 }, 0));
  }
});
