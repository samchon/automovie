import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanInput,
  IAutoMovieJointPose,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../../internal/test/people/HUMAN_TEST_PEOPLE";
import { AutoMovieHumanoidJointAxes } from "../../rom/AutoMovieHumanoidJointAxes";
import { AutoMovieHumanoidRestFrame } from "../../rom/AutoMovieHumanoidRestFrame";
import { HUMAN_CAPTURE_TOUCHES } from "./HUMAN_CAPTURE_TOUCHES";
import { prepareHumanCaptureTouch } from "./prepareHumanCaptureTouch";

/** Metres within which the touch is asked. */
const NEAR: number = 0.0005;

const person: IAutoMovieHumanInput = {
  type: "human", id: "person", location: { file: "person.ts", line: 1, column: 1 }, parameters: HUMAN_TEST_PEOPLE.averageMan.params,
};
const compiler: AutoMovieCompiler = new AutoMovieCompiler();
const rig = compiler.model.product(person, { type: "rig" });
const humanoid = compiler.model.product(person, { type: "humanoid" });
compiler.close();
assert.ok(rig.success && humanoid.success);
const { skeleton } = humanoid.value;
const { sites } = rig.value;
const resolve = AutoMovieGeometryKinematicsOperations.prepareResolvePose(skeleton, AutoMovieHumanoidJointAxes, AutoMovieHumanoidRestFrame);
const touch = prepareHumanCaptureTouch(HUMAN_TEST_PEOPLE.averageMan.params);

/** A site on the shared skeleton, which knows nothing of the staging. */
function siteOf(joints: readonly IAutoMovieJointPose[], id: string): { readonly point: IAutoMovieVector3; readonly normal: IAutoMovieVector3 } {
  const { on } = sites!.find((site) => site.id === id)!;
  assert.ok(on.type === "link");
  const { worldPosition, worldRotation } = resolve({ skeleton: skeleton.id, root: null, joints: [...joints] })
    .find(({ bone }) => bone === on.id)!;
  return {
    point: V.add(worldPosition, Q.rotateVector(worldRotation, on.frame.position)),
    normal: Q.rotateVector(worldRotation, Q.rotateVector(on.frame.rotation, { x: 0, y: 1, z: 0 })),
  };
}

test("a palm lies on the cheek and on the chest of its own body, face to face", (): void => {
  for (const shown of [HUMAN_CAPTURE_TOUCHES["hand-on-cheek"], HUMAN_CAPTURE_TOUCHES["arm-across-chest"]]) {
    const joints = touch(shown);
    const [on, by] = [siteOf(joints, shown.on), siteOf(joints, shown.by)];
    const gap: number = V.distance(on.point, by.point);
    assert.ok(gap <= NEAR, `${shown.by} is ${gap} m from ${shown.on}`);
    assert.ok(V.dot(on.normal, by.normal) < 0, shown.on);
  }
});

test("seated thighs meet at their inner sides and keep the bend of the seat", (): void => {
  const { on, by, from } = HUMAN_CAPTURE_TOUCHES["seated-thighs-together"];
  const joints = touch(HUMAN_CAPTURE_TOUCHES["seated-thighs-together"]);
  const [left, right] = [siteOf(joints, on), siteOf(joints, by)];
  assert.ok(Math.abs(V.dot(V.subtract(right.point, left.point), left.normal)) <= NEAR);
  for (const { of, value } of from) if (of.endsWith("LowerLeg")) {
    const { flexion } = joints.find(({ bone }) => bone === of)!;
    assert.ok(Math.abs(flexion! - value) <= 0.5, `${of} bends by ${flexion}`);
  }
});

test("a place that no pose of the arm reaches still gives a pose", (): void => {
  const joints = touch({ on: "rightForearm", by: "rightPalm", from: [], hold: {} });
  assert.deepEqual(joints.map(({ bone }) => bone), ["rightHand"]);
  assert.ok(Object.values(joints[0]!).every((value) => typeof value === "string" || Number.isFinite(value)));
});
