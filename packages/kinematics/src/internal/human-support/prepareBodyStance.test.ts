import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareBodyFit } from "../body-solve/prepareBodyFit";
import type { IHumanAction } from "../human-action/IHumanAction";
import { limbFindings } from "../human-action/limbFindings";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import type { IRig } from "../performance/retainedRigs";
import { prepareSupport } from "./prepareSupport";

type Part = Extract<IHumanAction.Part, { type: "support" }>;

const ROOT: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
const THIGH: number = 0.375;
const SHIN: number = 0.5;

function link(bone: AutoMovieHumanoidBone, parent: AutoMovieHumanoidBone | null, x: number, y: number): IAutoMovieBone {
  return { bone, parent, constraint: null, rest: { ...Transform.identity(), translation: { x, y, z: 0 } } };
}
const SKELETON: IAutoMovieSkeleton = { id: "athlete", bones: [
  link("hips", null, 0, 1), link("spine", "hips", 0, 0.25),
  ...([["left", 0.125], ["right", -0.125]] as const).flatMap(([side, x]): IAutoMovieBone[] => [
    link(`${side}UpperLeg`, "hips", x, 0), link(`${side}LowerLeg`, `${side}UpperLeg`, 0, -THIGH),
    link(`${side}Foot`, `${side}LowerLeg`, 0, -SHIN)]),
] };
const RESOLVE = K.prepareResolvePose(SKELETON, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
const SOLE_POINTS = [["sole", 0], ["heel", -0.125], ["ball", 0.125], ["toe", 0.2]] as const;

/** A standing body whose straight legs are exactly as long as its hips are high. */
const BODY: IRig = {
  human: true, skeleton: SKELETON, stature: 2, parents: new Map(SKELETON.bones.map(({ bone, parent }) => [bone, parent])),
  measures: new Map([["footBreadth", 0.1]]),
  sites: new Map(([["Left", "leftFoot"], ["Right", "rightFoot"]] as const).flatMap(([side, bone]) =>
    SOLE_POINTS.map(([name, z]) => [name + side, { bone,
      frame: { position: { x: 0, y: -0.125, z }, rotation: { x: 0, y: 0, z: 1, w: 0 } } }] as const))),
  resolve: (pose: IAutoMoviePose): IAutoMovieResolvedBones => K.indexResolvedBones(RESOLVE(pose)),
  segments: { id: "athlete", mass: 70, centerOfMass: { x: 0, y: 1, z: 0 }, provenance: "fixture", joints: [],
    segments: ([["hips", 40, 0], ["spine", 30, 0.25]] as const).map(([bone, mass, y]) => ({ bone, mass, neutral: ROOT,
      centerOfMass: { x: 0, y, z: 0 }, shapes: [], inertia: { x: 2, y: 1, z: 2 }, inertiaRotation: Q.identity() })) },
};

function exercise(part: Part): IHumanAction {
  return { parts: [part], row: {
    action: "exercise", performer: "a", program: "gym", occurrence: { root: "exercise", path: [], iterations: [] },
    role: null, overlay: null, entry: 2, interval: { start: 2, end: 5 }, entryBase: "standing", exitBase: "standing",
    defaults: [], variations: [], requested: undefined, events: [], decisive: null,
    instants: Object.entries({ start: 2, load: 3, high: 3.25, push: 4, end: 5 }).map(([name, filmSecond]) => ({ name, filmSecond })),
  } };
}

test("a step is highest at its declared instant, turns as declared and leaves the balance only about a free posture", () => {
  const left = { type: "foot", side: "left" } as const;
  function step(apex: string | undefined) {
    const part: Part = { type: "support", props: {
      contacts: [
        { effector: { type: "foot", side: "right" } }, { effector: left, end: "load" },
        { effector: left, start: "push", lift: 0.08, heading: 30, ...(apex !== undefined && { apex }),
          target: { type: "world", transform: { ...ROOT, position: { x: 0.125, y: 0, z: 0.1 } } } },
      ],
      keys: [{ time: "load", posture: "entered" }, { time: "push", posture: "entered", balance: "free" },
        { time: "end", posture: "entered" }],
    } };
    const prepared = prepareSupport(exercise(part), part, BODY, ROOT, [], []);
    assert.ok(prepared.success, prepared.success ? undefined : JSON.stringify(prepared.errors));
    return prepared.value;
  }
  for (const [apex, second] of [[undefined, 3.5], ["high", 3.25]] as const) {
    const { at, unbalanced } = step(apex);
    const height = (k: number): number => at(3 + k / 64, false).limbs.leftLeg!.point.y;
    let best: number = 0;
    for (let k: number = 1; k <= 64; ++k) if (height(k) > height(best)) best = k;
    assert.equal(3 + best / 64, second);
    assert.ok(Math.abs(height(best) - (0.125 + 0.08)) < 1e-9);
    const { y, w } = at(5, true).limbs.leftLeg!.rotation!;
    assert.ok(Math.abs(2 * Math.atan2(y, w) - 30 * Q.DEG2RAD) < 1e-9);
    assert.deepEqual(unbalanced, [{ start: 3, end: 5 }]);
  }
});

test("a stance too wide for the legs lowers the pelvis until both ankles are within reach", () => {
  const part: Part = { type: "support", props: {
    balance: "free",
    contacts: [
      { effector: { type: "foot", side: "right" } },
      { effector: { type: "foot", side: "left" }, end: "load", lift: 0.08 },
      { effector: { type: "foot", side: "left" }, start: "push", lift: 0.08,
        target: { type: "world", transform: { ...ROOT, position: { x: 0.35, y: 0, z: 0.35 } } } },
    ],
    keys: [{ time: "push", posture: "entered", stop: true }, { time: "end", posture: "entered", stop: true }],
  } };
  const prepared = prepareSupport(exercise(part), part, BODY, ROOT, [], []);
  assert.ok(prepared.success, prepared.success ? undefined : JSON.stringify(prepared.errors));
  const { at, contacts, knots, unbalanced = [] } = prepared.value;
  const legs = (["leftLeg", "rightLeg"] as const).map((limb) => ({ limb, fit: prepareLimbFit(BODY, limb, true)! }));
  function read({ filmSecond, side }: Reader.IInstant): Reader.ISubject {
    const { root, joints, limbs: goals, velocity, angularVelocity } = at(filmSecond, side === "left");
    let pose: IAutoMoviePose = { skeleton: SKELETON.id, root: null, joints: [...joints] };
    let bones: IAutoMovieResolvedBones = BODY.resolve!(pose);
    const limbs: Reader.ILimb[] = [];
    for (const { limb, fit } of legs) {
      const goal = goals[limb];
      if (!goal) continue;
      const fitted = fit(root, pose, bones, goal, "stance");
      assert.ok(fitted.success);
      ({ pose, bones } = fitted.value);
      limbs.push(fitted.value.observation);
    }
    return { id: "a", root, placement: null, motion: { pose, expression: null }, bones, limbs, polygon: null, clinical: null,
      frames: [], velocity, angularVelocity, travel: [], layers: [], coverage: null, surfaces: [], bindings: [] };
  }
  function sole(bone: "leftFoot" | "rightFoot") {
    return SOLE_POINTS.flatMap(([, z]) => [-0.05, 0.05].map((x) => ({ bone, local: { x, y: -0.125, z } })));
  }
  const { movers: [mover] } = prepareBodyFit({ interval: { start: 2, end: 5 }, events: knots, members: [{
    id: "a", rig: BODY, contacts, supports: { terms: [], pins: [], unbalanced, loads: [] },
    loose: () => false, added: null, terms: () => null,
    material: () => ({ segments: BODY.segments!, soles: { leftFoot: sole("leftFoot"), rightFoot: sole("rightFoot") } }), read,
  }] });
  assert.ok(mover, "the stance as it is stated needs longer legs");
  for (const filmSecond of [4, 4.25, 4.5, 5]) {
    const stated: Reader.ISubject = read({ filmSecond });
    assert.ok(stated.limbs.flatMap(limbFindings).length);
    const { subject } = mover(stated, { filmSecond });
    assert.deepEqual(subject.limbs.flatMap(limbFindings), []);
    function joint(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
      return Rigid.preparePoint(subject.root)(subject.bones![Index[bone]]!.worldPosition);
    }
    assert.ok(joint("hips").y < 1, "the pelvis must lower for a wide stance");
    for (const side of ["left", "right"] as const) {
      const { point } = at(filmSecond, false).limbs[`${side}Leg`]!;
      assert.ok(V.distance(joint(`${side}Foot`), point) <= Film.FILM_REFINEMENT);
      assert.ok(V.distance(joint(`${side}UpperLeg`), joint(`${side}Foot`)) <= THIGH + SHIN + 1e-9);
    }
  }
});
