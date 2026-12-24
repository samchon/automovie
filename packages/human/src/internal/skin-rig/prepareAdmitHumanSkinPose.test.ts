import { AutoMovieGeometryRigPoseOperations as RigPose } from "@automovie/geometry";
import type { IAutoMovieRigPose, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createHumanHingeRig } from "../test/skin-rig/createHumanHingeRig";
import { stateHumanValues } from "../test/skin-rig/stateHumanValues";
import { prepareAdmitHumanSkinPose } from "./prepareAdmitHumanSkinPose";

const hinged = createHumanHingeRig("hips", { x: 0, y: 0, z: 1 }, [
  { link: "leftLowerLeg", parent: "hips", at: { x: 0, y: -1, z: 0 }, most: 90 },
]);
const { rig } = RigPose.prepareRigPoser({
  ...hinged,
  rig: {
    ...hinged.rig,
    channels: ["jawOpen", "mouthSmileLeft"].map((id) => (
      { id, unit: "share", range: { least: 0, most: 1 }, rest: 0 }
    )),
  },
});
const admit = prepareAdmitHumanSkinPose(rig);
const poseOf = (...values: Parameters<typeof stateHumanValues>): IAutoMovieRigPose =>
  ({ root: null, values: stateHumanValues(...values) });

test("a pose inside every limit is drawn as it is, without a word", (): void => {
  const pose: IAutoMovieRigPose = poseOf({ leftLowerLeg: { flexion: 90 }, jawOpen: 1 });
  assert.deepEqual(admit(pose), { drawn: pose, warnings: [] });
});

test("a value past its limit is told with the value that is drawn", (): void => {
  const { warnings } = admit(poseOf({ leftLowerLeg: { flexion: 120 } }));
  assert.equal(warnings.length, 1);
  assert.equal(warnings[0]!.severity, "warning");
  assert.equal(warnings[0]!.value, 120);
  assert.match(warnings[0]!.reason, /leftLowerLeg\.flexion.*drawn at 90/u);
});

test("a value past its limit by less than can be seen brings no warning", (): void => {
  const warningsAt = (flexion: number): number =>
    admit(poseOf({ leftLowerLeg: { flexion } })).warnings.length;
  assert.equal(warningsAt(90 + 5e-7), 0);
  assert.equal(warningsAt(90 + 2e-6), 1);
});

test("what the skin does not have and the earlier of two values are told", (): void => {
  const { warnings } = admit({
    root: null,
    values: [
      ...stateHumanValues({ head: { flexion: 10 }, leftLowerLeg: { flexion: 10, twist: 5 }, blink: 1 }),
      ...stateHumanValues({ leftLowerLeg: { flexion: 20 } }),
    ],
  });
  assert.deepEqual(warnings.map(({ value }) => value).sort(), [1, 10, 10, 5]);
  for (const name of ["head.flexion", "leftLowerLeg.twist", "blink"])
    assert.ok(warnings.some(({ reason }) => reason.includes(`no "${name}"`)), name);
  assert.ok(warnings.some(({ reason }) => /leftLowerLeg\.flexion.*more than once/u.test(reason)));
});

test("a root whose turn is not of unit length is drawn as it is, and told", (): void => {
  const pose: IAutoMovieRigPose = { root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 2 } }, values: [] };
  const { drawn, warnings } = admit(pose);
  assert.deepEqual(drawn, pose);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0]!.reason, /length 2/u);
});

test("a root without a turn stands upright", (): void => {
  const position: IAutoMovieRigidTransform["position"] = { x: 1, y: 2, z: 3 };
  const { drawn, warnings } = admit({ root: { position, rotation: { x: 0, y: 0, z: 0, w: 0 } }, values: [] });
  assert.deepEqual(drawn.root, { position, rotation: { x: 0, y: 0, z: 0, w: 1 } });
  assert.equal(warnings.length, 1);
});
