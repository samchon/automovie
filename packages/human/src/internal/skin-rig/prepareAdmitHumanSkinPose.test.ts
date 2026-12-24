import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieHelperPose,
  IAutoMoviePose,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareAdmitHumanSkinPose } from "./prepareAdmitHumanSkinPose";

const rest: IAutoMovieBone["rest"] = {
  translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
};
const hinge = { flexion: { min: 0, max: 90 }, abduction: null, twist: null };
const skeleton: IAutoMovieSkeleton = {
  id: "leg",
  bones: [
    { bone: "hips", parent: null, constraint: null, rest },
    { bone: "leftLowerLeg", parent: "hips", constraint: hinge, rest },
  ],
  helpers: [{ bone: "tongueTip", parent: "hips", constraint: hinge, rest }],
};
const admit = prepareAdmitHumanSkinPose({ skeleton, jointAxes: {} });
const turn = (bone: AutoMovieHumanoidBone, flexion: number): IAutoMoviePose["joints"][number] =>
  ({ bone, flexion, abduction: null, twist: null });
const curl = (flexion: number, extra: Partial<IAutoMovieHelperPose> = {}): IAutoMovieHelperPose =>
  ({ bone: "tongueTip", flexion, abduction: null, twist: null, ...extra });

test("a pose inside every limit is drawn as it is, without a word", (): void => {
  const pose: IAutoMoviePose = { skeleton: "leg", root: rest, joints: [turn("leftLowerLeg", 90)], helpers: [curl(90)] };
  assert.deepEqual(admit(pose), { drawn: pose, warnings: [] });
});

test("a joint past its limit keeps its angle, and the warning tells joint and distance", (): void => {
  const pose: IAutoMoviePose = { skeleton: "leg", root: null, joints: [turn("leftLowerLeg", 120)] };
  const { drawn, warnings } = admit(pose);
  assert.deepEqual(drawn, pose);
  assert.equal(warnings.length, 1);
  assert.equal(warnings[0]!.severity, "warning");
  assert.match(warnings[0]!.reason, /leftLowerLeg.* 30 degrees/u);
});

test("a joint past its limit by less than a pose is solved to brings no warning", (): void => {
  const warningsAt = (flexion: number): number =>
    admit({ skeleton: "leg", root: null, joints: [turn("leftLowerLeg", flexion)] }).warnings.length;
  // The tolerance is 0.001 radians, which is 0.0573 degrees.
  assert.equal(warningsAt(90.057), 0);
  assert.equal(warningsAt(90.058), 1);
});

test("what the skin does not have is left out, and the last of a repeated entry counts", (): void => {
  const { drawn, warnings } = admit({
    skeleton: "leg", root: null,
    joints: [turn("head", 10), turn("leftLowerLeg", 10), turn("leftLowerLeg", 20)],
    helpers: [curl(5), curl(6), { ...curl(7), bone: "leftUpperLid" }],
  });
  assert.deepEqual(drawn.joints, [turn("leftLowerLeg", 20)]);
  assert.deepEqual(drawn.helpers, [curl(6)]);
  assert.deepEqual(warnings.map(({ value }) => value), ["head", "leftLowerLeg", "tongueTip", "leftUpperLid"]);
});

test("a pose of another skeleton, a root without a turn and a helper without a size are drawn", (): void => {
  const { drawn, warnings } = admit({
    skeleton: "arm", root: { ...rest, rotation: { x: 0, y: 0, z: 0, w: 0 } }, joints: [turn("leftLowerLeg", 10)],
    helpers: [curl(95, { scale: { x: 1, y: 0, z: 1 } })],
  });
  assert.equal(drawn.skeleton, "leg");
  assert.deepEqual(drawn.root, rest);
  assert.deepEqual(drawn.joints, [turn("leftLowerLeg", 10)]);
  assert.deepEqual(drawn.helpers, [curl(95, { scale: null })]);
  assert.equal(warnings.length, 4);
  assert.match(warnings[3]!.reason, /tongueTip.*past its limit/u);
});
