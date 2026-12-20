import { vclose } from "@automovie/config";
import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISupportInput } from "../human-support/ISupportInput";
import { type IRig, rigSite } from "../performance/retainedRigs";
import type { IStanceTask } from "./IStanceTask";
import { prepareStanceFit } from "./prepareStanceFit";
import { prepareStanceJoints } from "./prepareStanceJoints";
import { prepareStanceSpan } from "./prepareStanceSpan";

function hinge(observe: () => void) {
  const root: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
  const seat: Frame = { rotation: { x: 0, y: 0, z: 1, w: 0 }, position: root.position };
  const skeleton: IAutoMovieSkeleton = { id: "seat", bones: [
    { bone: "hips", parent: null, constraint: null, rest: Transform.identity() },
    { bone: "rightUpperLeg", parent: "hips", constraint: null, rest: Transform.identity() },
    { bone: "rightLowerLeg", parent: "rightUpperLeg", rest: { ...Transform.identity(),
      translation: { x: -0.125, y: 0.125, z: 0.5 } },
      constraint: { flexion: { min: 0, max: 135 }, abduction: null, twist: null } },
  ] };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const rig: IRig = {
    skeleton, parents: new Map(skeleton.bones.map((item) => [item.bone, item.parent])),
    sites: new Map([
      ["seat", { bone: "hips", frame: seat }],
      ["kneeRight", { bone: "rightLowerLeg", frame: { position: { x: 0, y: 0, z: 0.125 },
        rotation: Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90) } }],
    ]),
    segments: { id: "load", mass: 1, centerOfMass: root.position, provenance: "Point load at the seat",
      segments: [{ bone: "hips", mass: 1, neutral: root, centerOfMass: root.position,
        shapes: [], inertia: { x: 1, y: 1, z: 1 }, inertiaRotation: root.rotation }], joints: [] },
    resolve(pose) {
      observe();
      return K.indexResolvedBones(resolve(pose));
    },
  };
  const input: ISupportInput = {
    root, rig, bones: K.indexResolvedBones(resolve({ skeleton: skeleton.id, joints: [], root: null })),
    joints: [], times: new Map(), entry: [], end: 1, station: () => undefined,
    row: { action: "fold", performer: "a", program: "transfer", occurrence: { root: "fold", path: ["fold"], iterations: [] },
      role: null, overlay: null, entry: 0, interval: { start: 0, end: 1 }, entryBase: "seated", exitBase: "kneeling",
      defaults: [], variations: [], requested: undefined, events: [], decisive: null, instants: [] },
  };
  const model = prepareStanceJoints(input, new Set(["rightLowerLeg"]));
  const fit = prepareStanceFit(input, model, 0);
  const knee: Frame = { ...root, position: { x: -0.125, y: 0, z: 0.5 } };
  const seated: IStanceTask = { bearing: { part: "seat", site: "seat", start: 0, end: 1 }, target: root };
  const bearing: IStanceTask = { bearing: { part: "rightLowerLeg", site: "kneeRight", start: 0, end: 1 }, target: knee };
  const folded = model.angles(0, 0, { rightLowerLeg: [90, 0, 0] }, false);
  return { root, rig, model, fit, knee, seated, bearing, folded };
}

test("a measured hinge skips descent at the preferred pose and fits a displaced knee without moving the seat", () => {
  let calls = 0;
  const { root, rig, model, fit, knee, seated, bearing, folded } = hinge(() => ++calls);
  const extended = model.angles(0, 0, { rightLowerLeg: [60, 0, 0] }, false);
  assert.ok(fit([seated, bearing], 0, folded, extended, false).accepted);
  assert.equal(calls, 1);
  const solved = fit([seated, bearing], 0, extended, extended, false);
  assert.ok(solved.accepted);
  assert.ok(calls > 2);
  const world = Rigid.prepareCompose(solved.root);
  assert.ok(vclose(world(rigSite(rig, solved.bones, "kneeRight")!).position, knee.position, Film.FILM_REFINEMENT));
  assert.ok(vclose(world(rigSite(rig, solved.bones, "seat")!).position, root.position, Film.FILM_REFINEMENT));
  const remote = { ...bearing, target: { ...knee, position: { ...knee.position, z: 2 } } };
  const refused = fit([seated, remote], 0, folded, folded, false);
  assert.ok(!refused.accepted && refused.miss > 1);
  const previous = calls;
  assert.ok(fit([seated, bearing], 0, folded, extended, false).accepted);
  assert.equal(calls, previous + 1);
});

test("the knee stays planted through a moving pelvis arc with all refinement confined to preparation", () => {
  let calls = 0;
  const { root, rig, model, fit, knee, bearing, folded } = hinge(() => ++calls);
  const leaning = model.angles(60, 0, { rightLowerLeg: [30, 0, 0] }, false);
  const held = [bearing];
  function key(second: number, x: number[]) {
    const result = fit(held, 0, x, x, false, false);
    assert.ok(result.accepted);
    return { second, x: result.x, position: result.root.position, yaw: 0 };
  }
  const a = key(0, folded), b = key(1, leaning);
  const span = prepareStanceSpan(rig, root, model, fit, Sampling.prepareMinimumJerk());
  const before = calls;
  const at = span(a, b, held);
  assert.ok(at);
  assert.ok(calls > before);
  const prepared = calls;
  const samples = [1, 0.5, 0.25, 0.75, 0, 0.25].map(at);
  assert.equal(calls, prepared);
  assert.deepEqual(samples[2], samples[5]);
  for (const pose of samples) {
    const bones = model.resolve(pose.joints);
    const skin = Rigid.prepareCompose(pose.root)(rigSite(rig, bones, "kneeRight")!);
    assert.ok(vclose(skin.position, knee.position, Film.FILM_SLIP / 2));
  }
});
