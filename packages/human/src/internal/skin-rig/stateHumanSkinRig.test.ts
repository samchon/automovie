import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigPoseOperations as RigPose,
  AutoMovieGeometryVector3 as V,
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

import { deriveHumanTubeRig } from "../test/skin-rig/deriveHumanTubeRig";
import type { IHumanChannelMotion } from "./IHumanChannelMotion";
import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import { stateHumanSkinRig } from "./stateHumanSkinRig";

describe("the rig of a drawn skin", () => {
  test("rests where the skin is bound", () => {
    const { derived, rest } = prepare();
    for (const { bone, parent, rest: own } of derived.skeleton.bones) {
      const posed: IAutoMovieResolvedBone = rest.get(bone)!;
      const upper: IAutoMovieResolvedBone | undefined = rest.get(parent ?? "");
      const from = upper ?? { worldPosition: { x: 0, y: 0, z: 0 }, worldRotation: Q.identity() };
      const place = V.add(
        from.worldPosition,
        Q.rotateVector(from.worldRotation, own.translation),
      );
      assert.ok(V.length(V.subtract(posed.worldPosition, place)) < 1e-9, bone);
      assert.ok(
        turnBetween(posed.worldRotation, Q.multiply(from.worldRotation, own.rotation)) < 1e-6,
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
      const zero: IAutoMovieQuaternion = Q.multiply(parent, joint.frame.rotation);
      assert.ok(Math.abs(turnBetween(zero, posed.get("rightLowerArm")!.worldRotation) - angle) < 1e-6);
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
      RigPose.prepareRigPoser(rig).pose(pose),
      RigPose.prepareRigPoser(rename(rig) as IAutoMovieSkinRig).pose(rename(pose) as IAutoMovieRigPose),
    ];
    assert.deepEqual(other, own);
  });
});

function prepare(expressionJoints: readonly IHumanChannelMotion[] = [
  { channel: "jawOpen", joint: "jaw", flexion: 10, abduction: 0, twist: 0 },
]) {
  const derived: IHumanDerivedSkinRig = deriveHumanTubeRig();
  const rig: IAutoMovieSkinRig = stateHumanSkinRig({
    ...derived,
    skeleton: { ...derived.skeleton, helpers: [], floors: [] },
    expressionJoints,
  });
  const poser = RigPose.prepareRigPoser(rig);
  const place = (pose: IAutoMovieRigPose): Map<string, IAutoMovieResolvedBone> =>
    new Map(
      RigPose.linkBones(poser.rig, poser.pose(pose).frames).map((bone) => [bone.bone, bone]),
    );
  return { derived, rig, place, rest: place({ root: null, values: [] }) };
}

/** Angle between two attitudes, degrees. */
function turnBetween(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  const { x, y, z, w } = Q.multiply(Q.inverse(a), b);
  return (360 / Math.PI) * Math.atan2(Math.hypot(x, y, z), Math.abs(w));
}
