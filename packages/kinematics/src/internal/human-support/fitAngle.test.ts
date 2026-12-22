import { nclose } from "@automovie/config";
import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type { IAutoMovieSkeleton } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRig } from "../performance/retainedRigs";
import { fitAngle } from "./fitAngle";

const skeleton: IAutoMovieSkeleton = { id: "leg", bones: [
  { bone: "hips", parent: null, constraint: null, rest: Transform.identity() },
  { bone: "leftUpperLeg", parent: "hips", constraint: null, rest: Transform.identity() },
  { bone: "leftLowerLeg", parent: "leftUpperLeg", constraint: null, rest: { ...Transform.identity(), translation: { x: 0, y: -0.4, z: 0 } } },
] };
const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
const rig: IRig = { skeleton, sites: new Map(), parents: new Map(skeleton.bones.map(({ bone, parent }) => [bone, parent])),
  resolve: (pose) => K.indexResolvedBones(resolve(pose)) };
const points = [
  [{ bone: "leftUpperLeg", point: { x: 0.1, y: 0, z: 0 } }, { bone: "leftUpperLeg", point: { x: -0.1, y: 0, z: 0 } }],
  [{ bone: "leftLowerLeg" }],
  [{ bone: "leftLowerLeg", point: { x: 0, y: -0.4, z: 0 } }],
] as const;

test("the joint at the vertex bends until the angle between the mean landmarks is as stated", () => {
  // A straight leg measures 180 degrees, less the flexion of its knee.
  const exact = fitAngle(rig, new Map([["leftLowerLeg", { bone: "leftLowerLeg", flexion: 20, abduction: 0, twist: 0 }]]),
    { points, degrees: { type: "exact", value: 100 } });
  assert.ok(exact && exact.bone === "leftLowerLeg" && nclose(exact.flexion!, 80, 1e-9));
  const range = { points, degrees: { type: "range", minimum: 80, maximum: 130 } } as const;
  const near = (flexion: number) => fitAngle(rig, new Map([["leftLowerLeg", { bone: "leftLowerLeg", flexion, abduction: 0, twist: 0 }]]), range)!.flexion!;
  assert.ok(nclose(near(10), 50, 1e-9));
  assert.equal(near(70), 70);
  assert.ok(nclose(near(120), 100, 1e-9));
});

test("an angle whose arms no joint parts has no answer", () => {
  assert.equal(fitAngle(rig, new Map(), { points: [points[0], points[1], points[0]], degrees: { type: "exact", value: 90 } }), undefined);
  assert.equal(fitAngle(rig, new Map(), { points: [points[0], points[1], [{ bone: "leftFoot" }]], degrees: { type: "exact", value: 90 } }), undefined);
});
