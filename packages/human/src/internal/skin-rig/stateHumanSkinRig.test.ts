import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigPoseOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigFreedom,
  IAutoMovieRigPose,
  IAutoMovieSkinRig,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import { createHumanTubeConstruction } from "../test/skin-rig/createHumanTubeConstruction";
import { deriveHumanTubeRig } from "../test/skin-rig/deriveHumanTubeRig";
import type { IHumanChannelMotion } from "./IHumanChannelMotion";
import type { IHumanBone } from "./IHumanBone";
import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import type { IRegisteredHumanConstruction } from "./IRegisteredHumanConstruction";
import { registerHumanSkinFrames } from "./registerHumanSkinFrames";
import { stateHumanSkinRig } from "./stateHumanSkinRig";

describe("the rig of a drawn skin", () => {
  test("each clinical frame is read only once along a chain of hinges", () => {
    let reads = 0;
    const bones: IHumanBone[] = Array.from({ length: 32 }, (_, i) => ({
      bone: String(i),
      parent: i ? String(i - 1) : null,
      rest: { translation: { x: 0, y: 0.1, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity(), scale: { x: 1, y: 1, z: 1 } },
      constraint: { flexion: { min: -10, max: 100 }, abduction: null, twist: null },
      get axes() {
        ++reads;
        return {
          flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 0, y: 1, z: 0 }, twist: { x: 0, y: 0, z: 1 },
        };
      },
    }));
    const { rig, readings } = stateHumanSkinRig({
      skeleton: { id: "chain", bones, helpers: [], follows: [], floors: [] },
      jointAxes: {}, restFrames: {}, expressionJoints: [],
    });
    assert.deepEqual(readings, []);
    assert.equal(rig.joints!.length, bones.length - 1);
    assert.ok(reads <= bones.length - 1, `${reads} frames for ${bones.length - 1} joints`);
  });

  test("rests where the skin is bound", () => {
    const { derived, rest } = prepare();
    for (const { bone, parent, rest: own } of derived.skeleton.bones) {
      const posed: IAutoMovieResolvedBone = rest.get(bone)!;
      const upper: IAutoMovieResolvedBone | undefined = rest.get(parent ?? "");
      const from = upper ?? { worldPosition: { x: 0, y: 0, z: 0 }, worldRotation: AutoMovieGeometryQuaternion.identity() };
      const place = AutoMovieGeometryVector3.add(
        from.worldPosition,
        AutoMovieGeometryQuaternion.rotateVector(from.worldRotation, own.translation),
      );
      assert.ok(AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(posed.worldPosition, place)) < 1e-9, bone);
      assert.ok(
        turnBetween(posed.worldRotation, AutoMovieGeometryQuaternion.multiply(from.worldRotation, own.rotation)) < 1e-6,
        bone,
      );
    }
  });

  test("states every value within its range at rest", () => {
    const { rig } = prepare();
    const values = (rig.rig.joints ?? []).flatMap(({ motion }): readonly IAutoMovieRigFreedom[] =>
      motion.type === "axes"
        ? motion.axes
        : motion.type === "ball"
          ? [motion.x, motion.y, motion.twist]
          : [],
    );
    for (const { range, rest } of values)
      if (range) assert.ok(range.least <= rest && rest <= range.most);
  });

  test("bends an elbow from the clinical zero and not from the bind", () => {
    const { rig, place } = prepare();
    const read = (value: number): Map<string, IAutoMovieResolvedBone> =>
      place({
        root: null,
        values: [
          { coordinate: { of: "rightLowerArm", axis: "flexion" }, value },
          { coordinate: { of: "rightLowerArm", axis: "twist" }, value: 0 },
        ],
      });
    const joint = rig.rig.joints!.find(({ id }) => id === "rightLowerArm")!;
    for (const angle of [0, 90]) {
      const posed = read(angle);
      const parent = posed.get("rightUpperArm")!.worldRotation;
      const zero: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(parent, joint.frame.rotation);
      assert.ok(Math.abs(turnBetween(zero, posed.get("rightLowerArm")!.worldRotation) - angle) < 1e-6);
    }
  });

  test.each([
    ["left", "tubes", -1], ["right", "tubes", 1],
    ["right", "averageWoman", 1], ["right", "heavyMan", 1],
  ] as const)("a bent %s elbow brings the hand forward to its shoulder on the bones of the %s", (side, name, out) => {
    const { place, rest } = prepare([], name === "tubes" ? undefined : lay(name));
    const [shoulder, elbow, wrist] = ["UpperArm", "LowerArm", "Hand"].map((bone) => rest.get(`${side}${bone}`)!.worldPosition);
    const [upper, fore] = [AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract(elbow!, shoulder!)), AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract(wrist!, elbow!))];
    // The forearm bends in the plane of the upper arm and forward. Out of that plane it keeps the lean of the bind.
    const lean = Math.abs(AutoMovieGeometryMath.asin(AutoMovieGeometryVector3.dot(fore, AutoMovieGeometryVector3.cross(upper, { x: 1, y: 0, z: 0 }))) * 180 / Math.PI);
    for (const flexion of [90, 140]) {
      const posed = place({ root: null, values: [{ coordinate: { of: `${side}LowerArm`, axis: "flexion" }, value: flexion }] });
      const hand = posed.get(`${side}Hand`)!.worldPosition;
      const reach = AutoMovieGeometryVector3.subtract(hand, elbow!);
      const angle = AutoMovieGeometryMath.acos(-AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.normalize(reach), upper) ) * 180 / Math.PI;
      const from = AutoMovieGeometryVector3.subtract(hand, shoulder!);
      const told = `${flexion} degrees: ${angle.toFixed(1)} at the elbow, lean ${lean.toFixed(1)}, hand from the shoulder ` +
        `${[from.x, from.y, out * from.z].map((value) => (1000 * value).toFixed(0)).join(", ")} mm ahead, up and out`;
      assert.ok(Math.abs(angle - (180 - flexion)) <= lean + 1e-6, told);
      assert.ok(reach.x > 0, told);
    }
  });

  test("turns a joint by its channel and lets a stated value win", () => {
    const { rig, place, rest } = prepare();
    const opened: IAutoMovieRigPose.IValue = { coordinate: { of: "jawOpen" }, value: 1 };
    const turned = place({ root: null, values: [opened] });
    const stated = place({
      root: null,
      values: [opened, { coordinate: { of: "jaw", axis: "flexion" }, value: 0 }],
    });
    assert.ok(rig.rig.channels!.some(({ id }) => id === "jawOpen"));
    const still = rest.get("jaw")!.worldRotation;
    assert.ok(Math.abs(turnBetween(still, turned.get("jaw")!.worldRotation) - 10) < 1e-6);
    assert.ok(turnBetween(still, stated.get("jaw")!.worldRotation) < 1e-6);
  });

  test("takes a joint through the stages of a channel and back", () => {
    const { place, rest } = prepare([{
      channel: "tongueLickSweep", joint: "jaw", flexion: 0, abduction: 0, twist: 0,
      way: [{ at: 0.25, flexion: 8, abduction: 0, twist: 0 }, { at: 0.75, flexion: 4, abduction: 0, twist: 0 }],
    }]);
    const still = rest.get("jaw")!.worldRotation;
    for (const [value, turn] of [[0, 0], [0.125, 4], [0.25, 8], [0.5, 6], [0.75, 4], [1, 0]] as const) {
      const turned = place({ root: null, values: [{ coordinate: { of: "tongueLickSweep" }, value }] });
      assert.ok(Math.abs(turnBetween(still, turned.get("jaw")!.worldRotation) - turn) < 1e-6, `${value}`);
    }
  });

  test("moves alike whatever its links, joints and channels are named", () => {
    const { rig } = prepare();
    const { links, joints = [], channels = [] } = rig.rig;
    const names: ReadonlyMap<string, string> = new Map(
      [...new Set([...links, ...joints, ...channels].map(({ id }) => id))].map((id, index) => [id, `#${(index * 7919) % 100003}`]),
    );
    assert.equal(new Set(names.values()).size, names.size);
    const rename = (value: unknown): unknown =>
      typeof value === "string"
        ? names.get(value) ?? value
        : Array.isArray(value)
          ? value.map(rename)
          : value !== null && typeof value === "object"
            ? Object.fromEntries(Object.entries(value).map(([key, one]) => [key, rename(one)]))
            : value;
    const pose: IAutoMovieRigPose = {
      root: null,
      values: joints.flatMap(({ id, motion }, index): readonly IAutoMovieRigPose.IValue[] =>
        motion.type === "axes"
          ? motion.axes.map((axis, number) => ({
              coordinate: { of: id, axis: axis.id }, value: axis.rest + ((index * 5 + number * 3) % 11) - 5,
            }))
          : [{ coordinate: { of: id, axis: "y" }, value: id === "leftUpperArm" ? -60 : 60 }]),
    };
    const [own, other] = [
      AutoMovieGeometryRigPoseOperations.prepareRigPoser(rig).pose(pose),
      AutoMovieGeometryRigPoseOperations.prepareRigPoser(rename(rig) as IAutoMovieSkinRig).pose(rename(pose) as IAutoMovieRigPose),
    ];
    assert.deepEqual(other, own);
  });
});

function prepare(expressionJoints: readonly IHumanChannelMotion[] = [
  { channel: "jawOpen", joint: "jaw", flexion: 10, abduction: 0, twist: 0 },
], body?: IRegisteredHumanConstruction) {
  const derived: IHumanDerivedSkinRig = deriveHumanTubeRig(body);
  const rig: IAutoMovieSkinRig = stateHumanSkinRig({
    ...derived,
    skeleton: { ...derived.skeleton, helpers: [], floors: [] },
    expressionJoints,
  });
  const poser = AutoMovieGeometryRigPoseOperations.prepareRigPoser(rig);
  const place = (pose: IAutoMovieRigPose): Map<string, IAutoMovieResolvedBone> =>
    new Map(
      AutoMovieGeometryRigPoseOperations.linkBones(poser.rig, poser.pose(pose).frames).map((bone) => [bone.bone, bone]),
    );
  return { derived, rig, place, rest: place({ root: null, values: [] }) };
}

/** The small body with the bones of a person, from the survey that the finished skins are built of. */
function lay(name: keyof typeof HUMAN_TEST_PEOPLE): IRegisteredHumanConstruction {
  const { skeleton, bind } = createRegisteredHumanSurvey(HUMAN_TEST_PEOPLE[name]);
  assert.ok(bind);
  return { ...createHumanTubeConstruction(), skeleton, bind, ...registerHumanSkinFrames(bind, { left: [0, 1], right: [0, 1] }) };
}

/** Angle between two attitudes, degrees. */
function turnBetween(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  const { x, y, z, w } = AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.inverse(a), b);
  return (360 / Math.PI) * AutoMovieGeometryMath.atan2(AutoMovieGeometryMath.hypot(x, y, z), Math.abs(w));
}
