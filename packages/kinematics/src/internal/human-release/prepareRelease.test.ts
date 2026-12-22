import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieBone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { incomingRelease } from "../audit/incomingRelease";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { ApplyGoals } from "../human-action/ApplyGoals";
import { prepareGoalFits } from "../human-action/prepareGoalFits";
import { prepareCustody } from "../human-custody/prepareCustody";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { initialCustody } from "../performance/initialCustody";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import type { IRetainedProps } from "../performance/retainedProps";
import { rigSite, type IRig } from "../performance/retainedRigs";
import type { IRelease } from "../projectile-flight/IRelease";
import { prepareRelease } from "./prepareRelease";

function frame(x: number, z: number): Frame {
  return { position: { x, y: 0, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

const interval = { start: 0, end: 5 };
const row: Reader.IAction = {
  performer: "a", action: "pass", program: "pass", role: null, overlay: null,
  occurrence: { root: "pass", path: ["delivery"], iterations: [1] },
  interval: { start: 2, end: 4 }, entry: 2, entryBase: null, exitBase: null, defaults: [],
  variations: [], decisive: 3, requested: undefined, events: [],
  instants: [{ name: "start", filmSecond: 2 }, { name: "back", filmSecond: 2.5 },
    { name: "out", filmSecond: 3 }, { name: "end", filmSecond: 4 }],
};
const centre = frame(0, 0.125).position;
const release: Frame = { ...frame(-0.375, 0.625), rotation: { x: 0, y: 1, z: 0, w: 0 } };
const swing: NonNullable<IRelease["props"]["swing"]> = {
  start: "start", point: { type: "world", transform: release }, follow: { metres: 0.0625 }, end: "end",
};
const pass: IRelease["props"] = {
  prop: "ball", sides: ["right"], time: "out", swing,
  aim: { type: "velocity", velocity: { x: 0, y: 0, z: 0.25 } },
};

function fixture(props: IRelease["props"] = pass, drag = false) {
  function bone(name: IAutoMovieBone["bone"], parent: IAutoMovieBone["parent"], x: number, z: number): IAutoMovieBone {
    return { bone: name, parent, constraint: null, rest: { ...Transform.identity(), translation: { x, y: 0, z } } };
  }
  const skeleton: IAutoMovieSkeleton = { id: "arm", bones: [
    bone("rightUpperArm", null, 0, 0), bone("rightLowerArm", "rightUpperArm", -0.5, 0),
    bone("rightHand", "rightLowerArm", 0, 0.5),
  ] };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const rig: IRig = {
    skeleton, parents: new Map(skeleton.bones.map((item) => [item.bone, item.parent])),
    resolve: (pose) => K.indexResolvedBones(resolve(pose)),
    sites: new Map([["gripRight", { bone: "rightHand", frame: frame(0, 0.0625) }]]),
  };
  const rigs = new Map([["a", rig]]);
  const retained: IRetainedProps = {
    declarations: [{ id: "ball", frame: frame(0, 0), points: {},
      held: { subject: "a", side: "right", site: "handle" } }],
    sites: new Map([["ball", new Map([["handle", frame(0, 0.03125)]])]]),
    bodies: new Map([["ball", {
      body: drag ? { mass: 1, centerOfMass: centre, drag: { coefficient: 1, area: 0.1 } } : null,
      sphere: { centre, radius: 0.125 },
    }]]),
    carrier(id, name, _at, actor) {
      const site = id === "a" && actor?.bones && name && rigSite(rig, actor.bones, name);
      return actor && site ? Rigid.prepareCompose(actor.root)(site) : undefined;
    },
  };
  const part: IHumanAction.Part = { type: "custodyLaunch", props };
  const snapshot: IPerformanceSnapshot = {
    selection: { target: "performance", id: "delivery" }, environment: undefined,
    performers: [], props: retained.declarations, groupContacts: [], simulations: [], forces: [],
    timing: { interval, performers: ["a"], humans: [{ row, parts: [part] }], actions: [row],
      calls: [], tracks: [], events: [], cues: [], interactions: [] },
  };
  const initial = initialCustody(retained, rigs, interval);
  assert.ok(initial.success);
  const hold = prepareCustody(snapshot, retained, rigs, initial.value);
  assert.deepEqual(hold.refusals, []);
  const { custody, contacts } = hold.value;
  const bones = rig.resolve!({ skeleton: skeleton.id, root: null, joints: [] });
  function base(_id: string, instant: Reader.IInstant): Reader.ISubject {
    return {
      id: "a", root: frame((instant.filmSecond - 2) / 8, 0), placement: null, motion: null,
      frames: [], bones, polygon: null, clinical: null, velocity: null, angularVelocity: null, limbs: [],
      layers: [], coverage: null, surfaces: [], bindings: [], travel: [],
    };
  }
  const context: IGoalContext = {
    rigs, base, actors: new Set(["a"]), custody, props: retained, terminal: interval.end, driven: new Map(),
    declarations: new Map(retained.declarations.map((item) => [item.id, item])),
  };
  const reads: Reader.IInstant[] = [];
  function reader(apply?: ApplyGoals, held = custody): Reader {
    return preparePerformanceReader({
      actions: [row], events: [], cues: [], interactions: [], simulations: [], contacts, custody: held,
    }, interval, (instant) => {
      reads.push(instant);
      const owner = base("a", instant);
      const result = apply?.(instant, owner);
      if (result && !result.success) return { ...result, value: null };
      return { success: true, value: {
        filmSecond: instant.filmSecond, performers: [result?.value ?? owner],
        shapes: [], flights: [], inHand: [], groupContacts: [], effects: [],
      } };
    }, undefined, retained, undefined, rigs);
  }
  const result = prepareRelease(snapshot, context, reader());
  function fitted() {
    assert.ok(result.success);
    const fits = prepareGoalFits(result.value.arms, rigs, interval.end);
    assert.ok(fits.success);
    const apply = fits.value.get("a");
    assert.ok(apply);
    return { plan: result.value, apply, playback: reader(apply) };
  }
  return { fitted, result, reads, reader, part, custody };
}

// Metre-scale positions and velocities from an analytic two-link fixture.
// Drake a09e1934 common/trajectories/test/piecewise_polynomial_generation_test.cc:469-486.
const precision = 1e-8;
// A one-sided quadratic at a cube-root step leaves an error of that step
// squared, times the third derivative of the delivery, which is below 100.
const slope = 1e-7;

test("a rotated eccentric ball leaves the moving arm on the named film instant", () => {
  const target: Vector = { x: -0.375, y: -Gravity.STANDARD / 2, z: 0.75 };
  const placed = fixture({ ...pass, aim: {
    type: "target", duration: 1, tolerance: 0,
    target: { type: "world", transform: { ...release, position: target } },
  } });
  const { playback, plan } = placed.fitted();
  const fitted = plan.fitted(playback);
  assert.ok(fitted.success);
  assert.ok(vclose(fitted.value.get(placed.part)!.get("ball")!.velocity, { x: 0, y: 0, z: 0.25 }, slope));
  const frame = playback.prop("ball", { filmSecond: 3, side: "left" });
  assert.ok(frame.success && vclose(frame.value.position, release.position, precision));
  assert.ok(!playback.prop("ball", { filmSecond: 3, side: "right" }).success);
  // The separately sampled audit uses the observation step of the throwing cases.
  const incoming = incomingRelease(playback, "ball", centre, 3, { step: 1 / 480, until: 4, target });
  assert.ok(incoming && incoming.miss < 0.01);
});

test("an aim against the air asks the arm for the speed that the drag takes", () => {
  const target: Vector = { x: -0.375, y: -Gravity.STANDARD / 2, z: 0.75 };
  const aim: IRelease["props"]["aim"] = { type: "target", duration: 1, tolerance: 0,
    target: { type: "world", transform: { ...release, position: target } } };
  const [free, dragged] = [false, true].map((drag) => {
    const placed = fixture({ ...pass, aim }, drag);
    const { plan, playback } = placed.fitted();
    const fitted = plan.fitted(playback);
    assert.ok(fitted.success);
    return fitted.value.get(placed.part)!.get("ball")!.velocity;
  });
  // The ball loses part of both its fall and its way, so it leaves lower and faster.
  assert.ok(dragged!.y < free!.y && dragged!.z > free!.z);
});

test("a hand with no aim passes its release at the speed of its own swing", () => {
  const placed = fixture({ ...pass, aim: { type: "inherit" }, swing: { ...swing, follow: undefined } });
  const { plan, playback } = placed.fitted();
  const fitted = plan.fitted(playback);
  assert.ok(fitted.success);
  const { velocity } = fitted.value.get(placed.part)!.get("ball")!;
  function centreAt(second: number): Vector {
    const prop = playback.prop("ball", { filmSecond: second, side: "left" });
    assert.ok(prop.success);
    return Rigid.preparePoint(prop.value)(centre);
  }
  // One second before and one after give 6 / 5 of the way per second. The hand
  // then slows evenly and covers half of that.
  const before = centreAt(2 + 1e-9), at = centreAt(3);
  assert.ok(vclose(velocity, V.scale(V.subtract(at, before), 6 / 5), 1e-6));
  const grown = playback.read({ filmSecond: 4, side: "left" }), left = playback.read({ filmSecond: 3, side: "left" });
  assert.ok(grown.success && left.success);
  const wrist = (sample: Reader.ISample): Vector => sample.performers[0]!.limbs[0]!.actual.position;
  assert.ok(vclose(V.subtract(wrist(grown.value), wrist(left.value)), V.scale(velocity, 0.5), 1e-6));
});

test("a mimed throw swings the open hand and lets nothing go", () => {
  const placed = fixture({ ...pass, prop: undefined });
  assert.ok(placed.result.success);
  assert.equal(placed.result.value.arms.length, 1);
  assert.equal(placed.result.value.arms[0]!.held, undefined);
  const { plan, playback } = placed.fitted();
  const fitted = plan.fitted(playback);
  assert.ok(fitted.success && fitted.value.size === 0);
});

test("a long recovery stops at the requested forward distance without reversing", () => {
  const { playback } = fixture().fitted();
  function wrist(second: number): number {
    const sample = playback.read({ filmSecond: second, side: "left" });
    assert.ok(sample.success);
    return sample.value.performers[0]!.limbs[0]!.actual.position.z;
  }
  const end = wrist(4);
  const release = wrist(3);
  const late = wrist(3.75);
  const early = wrist(3.25);
  assert.ok(nclose(end - release, 0.0625, precision));
  assert.ok(release < early && early < late && late < end);
  assert.ok(nclose(wrist(3.75), late, 0));
});

test("wind-up goals end before the wrist landmark and the fitted material keeps its grip offset", () => {
  const placed = fixture({ ...pass, swing: {
    ...swing, landmark: "wrist", back: "back", follow: { metres: 0.125 },
    stages: [{ type: "goal", start: "back", goal: {
      effector: { type: "held", prop: "ball" }, target: { type: "world", transform: frame(-0.5, 0.375) },
    } }],
  } });
  const { plan, playback } = placed.fitted();
  const ball = playback.prop("ball", { filmSecond: 2.5, side: "left" });
  assert.ok(ball.success && vclose(ball.value.position, frame(-0.5, 0.375).position, precision));
  const endpoint = playback.prop("ball", { filmSecond: 3, side: "left" });
  assert.ok(endpoint.success && nclose(endpoint.value.position.z, 0.59375, precision));
  assert.ok(plan.fitted(playback).success);
});

test("a straight arm and a wrist at the pole of its angles still give the velocity they have", () => {
  for (const transform of [frame(0.125, 1), {
    position: frame(-0.375, 0.5).position, rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
  }]) {
    const placed = fixture({ ...pass, swing: { ...swing, landmark: "wrist", point: { type: "world", transform } } });
    const { plan, playback } = placed.fitted();
    const fitted = plan.fitted(playback);
    assert.ok(fitted.success);
    // Both poses resolve angles only to the square root of the rounding, over a step of 6 microseconds.
    assert.ok(vclose(fitted.value.get(placed.part)!.get("ball")!.velocity, { x: 0, y: 0, z: 0.25 }, 1e-3));
  }
});

test("a flight takes the velocity of the displayed hand and needs one grip until the release", () => {
  const placed = fixture();
  const { plan, apply } = placed.fitted();
  // Without the solved arm the hand only rides the root, an eighth of a metre per second.
  const riding = plan.fitted(placed.reader());
  assert.ok(riding.success);
  assert.ok(vclose(riding.value.get(placed.part)!.get("ball")!.velocity, { x: 0.125, y: 0, z: 0 }, slope));
  const grip = placed.custody[0]!;
  assert.ok(!plan.fitted(placed.reader(apply, [
    { ...grip, interval: { start: 2.5, end: 3 } },
  ])).success);
});

test("the compiler refuses a missing release frame, wind-up or delivery span and a backward follow", () => {
  for (const variant of [
    { ...swing, point: undefined }, { ...swing, back: "back" },
    { ...swing, start: "out" }, { ...swing, end: "out" }, { ...swing, follow: { metres: -1 } },
  ]) assert.ok(!fixture({ ...pass, swing: variant }).result.success);
});
