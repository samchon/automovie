import {
  AutoMovieGeometryBodySolveOperations as Solve,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryHumanoidRomOperations as Humanoid,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IBodyHold } from "./IBodyHold";
import { prepareLimbPlacing } from "./prepareLimbPlacing";

const link = (bone: Bone, parent: Bone | null, y: number): IAutoMovieBone => ({ bone, parent, constraint: null,
  rest: { translation: { x: 0, y, z: 0 }, rotation: Q.identity(), scale: { x: 1, y: 1, z: 1 } } });
const LIMB = ["leftUpperLeg", "leftLowerLeg", "leftFoot"] as const;
/** A leg of 0.42 and 0.41 m under a hip at 0.9 m. */
const BODY = Solve.prepareArticulatedBody({
  skeleton: { id: "leg", bones: [link("hips", null, 0.95), link("leftUpperLeg", "hips", -0.05), link("leftLowerLeg", "leftUpperLeg", -0.42),
    link("leftFoot", "leftLowerLeg", -0.41)] },
  constraint: (bone) => Humanoid.DEFAULT_HUMANOID_ROM[bone] ?? null, stride: 0.83, bones: new Set<Bone>(LIMB),
  jointAxes: AutoMovieGeometryHumanoidJointAxes, restFrames: Humanoid.HUMANOID_REST_FRAMES,
  segments: [{ bone: "hips", mass: 40, centre: V.create(0, 0, 0) }, ...LIMB.map((bone) => ({ bone, mass: 4, centre: V.create(0, -0.1, 0) }))],
});
const place = prepareLimbPlacing(BODY);
const ROOT: Frame = { position: V.create(0, 0, 0), rotation: Q.identity() };
const bent = (flexion: number): IAutoMovieJointPose[] => [
  { bone: "leftUpperLeg", flexion: flexion / 2, abduction: 0, twist: 0 }, { bone: "leftLowerLeg", flexion, abduction: 0, twist: 0 },
  { bone: "leftFoot", flexion: flexion / 2, abduction: 0, twist: 0 }];
const hold = (target: Vector | null, attitude: Frame["rotation"] | null, local: Vector = V.create(0, 0, 0)): IBodyHold => ({
  bone: "leftFoot", local, facing: Q.identity(), target, attitude, exact: true, limb: "leftLeg", goal: null, terms: { free: [], span: null, on: null } });

/** Shift the hips under a leg that holds its foot, and bring the foot back. */
function shifted(flexion: number, by: Vector, asked?: (foot: Frame) => IBodyHold) {
  const pose = BODY.open();
  pose.refer(ROOT, bent(flexion));
  const foot: Frame = pose.frame("leftFoot");
  const change: Float64Array = new Float64Array(BODY.count);
  for (const [i, value] of [by.x, by.y, by.z].entries()) change[i] = value / BODY.scales[i]!;
  pose.move(change, 0);
  const own: IBodyHold = asked?.(foot) ?? hold(foot.position, foot.rotation);
  const raw: Float64Array = change.slice();
  const led: boolean = place(pose, change, own, { position: own.target ?? V.create(0, 0, 0), rotation: own.attitude ?? Q.identity() });
  return { pose, foot, change, raw, led };
}

describe("prepareLimbPlacing", () => {
  it("brings a foot back to its place and attitude by the joints of its leg alone", () => {
    for (const flexion of [15, 60]) {
      const { pose, foot, change, raw, led } = shifted(flexion, V.create(0.01, -0.02, 0.015));
      const { position, rotation } = pose.frame("leftFoot");
      assert.ok(led);
      assert.ok(V.distance(position, foot.position) < 1e-12, `${V.distance(position, foot.position)}`);
      assert.ok(Q.angle(rotation, foot.rotation) < 1e-7, `${Q.angle(rotation, foot.rotation)}`);
      assert.deepEqual([...change.subarray(0, 6)], [...raw.subarray(0, 6)]);
    }
  });

  it("bends a stretched knee forward, where its slope is zero", () => {
    const { pose, foot } = shifted(0, V.create(0, -0.005, 0));
    assert.ok(V.distance(pose.frame("leftFoot").position, foot.position) < 1e-9);
    // By the law of cosines 5 mm less than 0.83 m.
    const expected: number = 180 - Math.acos((0.42 ** 2 + 0.41 ** 2 - 0.825 ** 2) / (2 * 0.42 * 0.41)) / Q.DEG2RAD;
    const { flexion } = pose.joints().find(({ bone }) => bone === "leftLowerLeg")!;
    assert.ok(Math.abs(flexion! - expected) < 1e-6, `${flexion} and ${expected}`);
  });

  it("leaves a leg as it was whose place is out of reach", () => {
    const { change, raw, led } = shifted(0, V.create(0, 0.02, 0));
    assert.equal(led, false);
    assert.deepEqual(change, raw);
  });

  it("brings a held point where the foot may turn", () => {
    const local: Vector = V.create(0, -0.05, 0.12);
    const wanted: Vector = V.create(0.01, 0.06, 0.2);
    const { pose } = shifted(40, V.create(0, 0, 0), () => hold(wanted, null, local));
    assert.ok(V.distance(pose.point("leftFoot", local), wanted) < 1e-9, `${V.distance(pose.point("leftFoot", local), wanted)}`);
  });

  it("moves nothing for a place that is only sought", () => {
    const { change, raw } = shifted(30, V.create(0, -0.01, 0), (foot) => ({ ...hold(foot.position, foot.rotation), exact: false }));
    assert.deepEqual(change, raw);
  });
});
