import { nclose } from "@automovie/config";
import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieBone,
  IAutoMovieMotionHumanPartFingerOverlay as Overlay,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IRig } from "../performance/retainedRigs";
import { prepareFingerOverlay } from "./prepareFingerOverlay";

const interval = { start: 0, end: 10 };
const zero = { x: 0, y: 0, z: 0 };

function link(bone: Bone, parent: Bone | null): IAutoMovieBone {
  const free = { min: -10, max: 90 };
  return { bone, parent, constraint: { flexion: free, abduction: free, twist: null },
    rest: { translation: parent ? { x: -0.03, y: 0, z: 0 } : zero, rotation: Q.identity(), scale: { x: 1, y: 1, z: 1 } } };
}
const skeleton: IAutoMovieSkeleton = { id: "hand", bones: [
  link("rightHand", null), link("rightIndexProximal", "rightHand"), link("rightIndexIntermediate", "rightIndexProximal"),
] };
const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
const rig: IRig = {
  skeleton, resolve: (pose) => K.indexResolvedBones(resolve(pose)),
  parents: new Map(skeleton.bones.map(({ bone, parent }) => [bone, parent])), sites: new Map(),
};
/** A hand whose wrist and finger the actions have bent. */
const pose = { skeleton: "hand", root: null, joints: [
  { bone: "rightHand", flexion: 12, abduction: 0, twist: 0 },
  { bone: "rightIndexProximal", flexion: 10, abduction: 4, twist: 0 },
] } as const;
const subject: Reader.ISubject = {
  id: "a", root: { position: zero, rotation: Q.identity() }, motion: { pose: { ...pose, joints: [...pose.joints] }, expression: null },
  bones: rig.resolve!({ ...pose, joints: [...pose.joints] }), placement: null, frames: [], clinical: null, polygon: null,
  velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null, surfaces: [], bindings: [],
};

/** An action that shapes the index finger from the second one to the sixth, with a second for each way. */
function shape(own: Partial<Overlay["props"]> = {}, action: string = "sign", cut: number = 8): IHumanAction {
  return { row: {
    performer: "a", action, program: action, role: null, overlay: null,
    occurrence: { root: action, path: [action], iterations: [] },
    entry: 0, entryBase: "standing", exitBase: "standing", defaults: [], variations: [],
    interval: { start: 0, end: cut }, decisive: null, requested: undefined, events: [],
    instants: Object.entries({ start: 0, onset: 1, hold: 2, offset: 5, gone: 6, end: 8 })
      .map(([name, filmSecond]) => ({ name, filmSecond })),
  }, parts: [{ type: "fingerOverlay", props: {
    side: "right", weight: 0.5, onset: "onset", hold: "hold", offset: "offset", end: "gone",
    joints: { IndexProximal: [70, 4, 0], IndexIntermediate: [40, 0, 0] }, ...own,
  } }] };
}

function contact(start: number, end: number, part: Reader.IContact["part"] = "rightHand"): Reader.IContact {
  return { performer: "a", action: "hold", kind: "grip", part, support: { kind: "ground", height: 0 }, start, end, counterpart: null };
}

function prepare(actions: readonly IHumanAction[], contacts: readonly Reader.IContact[] = []) {
  return prepareFingerOverlay({ actions, contacts, rigs: new Map([["a", rig]]), interval });
}

function shown(actions: readonly IHumanAction[], second: number): Reader.ISubject {
  const built = prepare(actions);
  if (!built.success) assert.fail(JSON.stringify(built.errors));
  const laid = built.value.apply({ filmSecond: second }, subject);
  if (!laid.success) assert.fail(JSON.stringify(laid.errors));
  return laid.value;
}

function flexion({ motion }: Reader.ISubject, bone: Bone): number | undefined {
  return motion!.pose.joints.find((joint) => joint.bone === bone)?.flexion ?? undefined;
}

function refused(actions: readonly IHumanAction[], contacts?: readonly Reader.IContact[]): string {
  const built = prepare(actions, contacts);
  if (built.success) assert.fail("The shape was admitted.");
  return built.errors[0]!.kind;
}

describe("prepareFingerOverlay", () => {
  test("goes as far as its weight from the actions' fingers to the stated shape, and turns nothing else", () => {
    const whole = shown([shape()], 3);
    assert.ok(nclose(flexion(whole, "rightIndexProximal")!, 40) && nclose(flexion(whole, "rightIndexIntermediate")!, 20));
    assert.equal(flexion(whole, "rightHand"), 12);
    // The middle of a minimum-jerk ramp is half of the way.
    assert.ok(nclose(flexion(shown([shape()], 1.5), "rightIndexProximal")!, 25));
    assert.ok(nclose(flexion(shown([shape()], 5.5), "rightIndexProximal")!, 25));
    for (const second of [0.5, 1, 6, 9]) assert.equal(shown([shape()], second), subject);
    // The bones follow the angles: the tip lies where the bent finger puts it.
    const { bones, motion } = whole;
    assert.deepEqual(bones![Index.rightIndexIntermediate], rig.resolve!(motion!.pose)[Index.rightIndexIntermediate]);
    assert.notDeepEqual(bones![Index.rightIndexIntermediate], subject.bones![Index.rightIndexIntermediate]);
  });

  test("a cut shape goes over its own last ramp, and one that never starts shows nothing", () => {
    const cut: readonly IHumanAction[] = [shape({}, "sign", 3)];
    assert.ok(nclose(flexion(shown(cut, 3), "rightIndexProximal")!, 40));
    assert.ok(nclose(flexion(shown(cut, 3.5), "rightIndexProximal")!, 25));
    assert.equal(shown(cut, 4.1), subject);
    const built = prepare([shape({}, "sign", 0.5)]);
    assert.ok(built.success && built.value.performers.length === 0 && built.value.consumed.size === 1);
  });

  test("is refused on a hand that holds something meanwhile, and names the hold", () => {
    const built = prepare([shape()], [contact(4, 7)]);
    assert.ok(!built.success && built.errors[0]!.kind === "conflict" && built.errors[0]!.value === "hold");
    assert.ok(prepare([shape()], [contact(0, 1), contact(6, 9), contact(0, 10, "leftHand")]).success);
  });

  test("refuses a step, an unknown instant, an impossible angle, a missing joint and two shapes at once", () => {
    assert.equal(refused([shape({ hold: "onset" })]), "timing");
    assert.equal(refused([shape({ hold: "offset", offset: "hold" })]), "timing");
    assert.equal(refused([shape({ onset: "never" })]), "reference");
    assert.equal(refused([shape({ joints: { IndexProximal: [95, 0, 0] } })]), "range");
    assert.equal(refused([shape({ joints: { IndexDistal: [10, 0, 0] } })]), "reference");
    assert.equal(refused([shape(), shape({}, "other")]), "conflict");
    assert.ok(prepare([shape({ joints: { IndexProximal: [20, 0, 0] } }),
      shape({ joints: { IndexIntermediate: [20, 0, 0] } }, "other")]).success);
    // A step at the first instant of the film shows from there.
    assert.ok(nclose(flexion(shown([shape({ onset: "start", hold: "start" })], 0), "rightIndexProximal")!, 40));
  });
});
