import { nclose } from "@automovie/config";
import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRig } from "../performance/retainedRigs";
import { prepareLook } from "./prepareLook";

type Turns = Partial<Record<Bone, number>>;

const root = { position: V.create(), rotation: Q.identity() };

/**
 * Look at a place two metres away at the height of the eyes, so many degrees to
 * the left, with a trunk, neck and head that turn no further than `limits`.
 * `trunk` bounds the turn of its joints together, by default as a human's.
 * Returns the twist of each joint at the hold, after both eyes were found to see
 * the place.
 */
function gaze(degrees: number, limits: Turns, entered: Turns = {}, trunk?: number): Turns {
  function link(bone: Bone, parent: Bone | null, y: number, x = 0): IAutoMovieBone {
    const most = limits[bone];
    return { bone, parent, rest: { ...Transform.identity(), translation: { x, y, z: 0 } },
      constraint: most === undefined ? null : {
        flexion: { min: -30, max: 30 }, abduction: { min: -20, max: 20 }, twist: { min: -most, max: most },
      } };
  }
  const neck = limits.neck !== undefined;
  const skeleton: IAutoMovieSkeleton = { id: "body", bones: [
    link("hips", null, 1), link("spine", "hips", 0.1), link("chest", "spine", 0.2),
    ...(neck ? [link("neck", "chest", 0.2), link("head", "neck", 0.1)] : [link("head", "chest", 0.3)]),
    link("leftEye", "head", 0.05, 0.03), link("rightEye", "head", 0.05, -0.03),
  ], ...(trunk === undefined ? {} : { sumLimits: [{
    of: (["spine", "chest"] as const).map((bone) => ({ bone, axis: "twist" as const, weight: 1 })),
    bounds: [{ at: 0, min: -trunk, max: trunk }],
  }] }) };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const rig: IRig = { human: true, skeleton, resolve: (pose) => K.indexResolvedBones(resolve(pose)),
    sites: new Map(), parents: new Map(skeleton.bones.map(({ bone, parent }) => [bone, parent])) };
  const angle: number = degrees * Q.DEG2RAD;
  const place = { x: 2 * Math.sin(angle), y: 1.65, z: 2 * Math.cos(angle) };
  const look = prepareLook({ type: "lookAt", props: {
    start: "start", end: "end", target: { type: "world", transform: { position: place, rotation: Q.identity() } },
  } }, new Map([["start", 0], ["end", 4]]), "a", root,
  Object.entries(entered).map(([bone, twist]) => ({ bone: bone as Bone, flexion: 0, abduction: 0, twist: twist ?? 0 })), rig, []);
  assert.ok(look.success, look.success ? undefined : JSON.stringify(look.errors));
  const { joints } = look.value.read(2, false);
  const bones = rig.resolve!({ skeleton: skeleton.id, root: null, joints: [...joints] });
  for (const eye of ["leftEye", "rightEye"] as const) {
    const { worldPosition, worldRotation } = bones[Index[eye]]!;
    const sight = Q.rotateVector(worldRotation, { x: 0, y: 0, z: 1 });
    assert.ok(V.angleBetween(sight, V.subtract(place, worldPosition)) < 1e-6, eye);
  }
  return Object.fromEntries(joints.map(({ bone, twist }) => [bone, twist ?? 0]));
}

function same(actual: Turns, expected: Turns): void {
  for (const [bone, twist] of Object.entries(expected))
    assert.ok(nclose(actual[bone as Bone] ?? 0, twist!, 1e-9), `${bone} ${actual[bone as Bone]} instead of ${twist}`);
}

test("a joint of the trunk at its limit hands the rest of the turn to the other and the eyes arrive", () => {
  // Beyond the 15 degrees of the eyes, 130 degrees leave 30 to the trunk once neck and head took 85.
  for (const side of [1, -1]) {
    same(gaze(side * 130, { spine: 45, chest: 35, neck: 45, head: 40 }),
      { spine: side * 12, chest: side * 18, neck: side * 45, head: side * 40 });
    same(gaze(side * 130, { spine: 10, chest: 35, neck: 45, head: 40 }),
      { spine: side * 10, chest: side * 20, neck: side * 45, head: side * 40 });
    same(gaze(side * 130, { spine: 45, chest: 10, neck: 45, head: 40 }),
      { spine: side * 20, chest: side * 10, neck: side * 45, head: side * 40 });
  }
  // A lumbar spine that entered at its limit leaves the whole turn to the chest.
  same(gaze(130, { spine: 10, chest: 35, neck: 45, head: 40 }, { spine: 10 }),
    { spine: 10, chest: 30, neck: 35, head: 40 });
});

test("a trunk at the limit its joints share stays there and the neck or the eyes take the rest", () => {
  // A human trunk turns 45 degrees in all, though 60 are left to it here and its joints reach 80.
  for (const side of [1, -1])
    same(gaze(side * 160, { spine: 45, chest: 35, neck: 45, head: 40 }),
      { spine: side * 18, chest: side * 27, neck: side * 45, head: side * 40 });
  // Turned by 20 before the look, this one has room for 5 of its 10 degrees.
  same(gaze(110, { spine: 45, chest: 35, neck: 45, head: 40 }, { spine: 20 }, 25),
    { spine: 22, chest: 3, neck: 30, head: 40 });
});

test("a head at its limit hands the rest of the turn to the neck before the trunk joins and the eyes arrive", () => {
  for (const side of [1, -1]) {
    const turned = gaze(side * 95, { spine: 10, chest: 35, neck: 45, head: 40 });
    same(turned, { neck: side * 40, head: side * 40 });
    assert.ok(turned.spine === undefined && turned.chest === undefined);
  }
  // Without a neck the trunk takes over where the head ends.
  same(gaze(95, { spine: 10, chest: 35, head: 40 }), { spine: 10, chest: 30, head: 40 });
});
