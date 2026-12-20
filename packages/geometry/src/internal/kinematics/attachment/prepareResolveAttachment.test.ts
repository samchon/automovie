import { AutoMovieGeometryHumanoidRomOperations } from "../../../operations/AutoMovieGeometryHumanoidRomOperations";
import { AutoMovieGeometryKinematicsOperations } from "../../../operations/AutoMovieGeometryKinematicsOperations";
import { qclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareSkeletonPoseResolution } from "../forward-kinematics/prepareSkeletonPoseResolution";

import { prepareResolveAttachment } from "./prepareResolveAttachment";

const HUMANOID_REST_FRAMES = AutoMovieGeometryHumanoidRomOperations.HUMANOID_REST_FRAMES;
const HUMANOID_JOINT_AXES = AutoMovieGeometryKinematicsOperations.HUMANOID_JOINT_AXES;

const YAW: IAutoMovieQuaternion = {
  x: 0,
  y: Math.SQRT1_2,
  z: 0,
  w: Math.SQRT1_2,
};

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function transform(
  x = 0,
  y = 0,
  z = 0,
  rotation = IDENTITY,
): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: { ...rotation },
    scale: { x: 1, y: 1, z: 1 },
  };
}

function link(
  bone: AutoMovieHumanoidBone,
  parent: AutoMovieHumanoidBone | null,
  rest = transform(),
): IAutoMovieBone {
  return { bone, parent, rest, constraint: null };
}

function joint(
  bone: AutoMovieHumanoidBone,
  angles: Partial<Omit<IAutoMovieJointPose, "bone">>,
): IAutoMovieJointPose {
  return { bone, flexion: null, abduction: null, twist: null, ...angles };
}

function pose(
  skeleton: IAutoMovieSkeleton,
  joints: IAutoMovieJointPose[] = [],
  root: IAutoMovieTransform | null = null,
): IAutoMoviePose {
  return { skeleton: skeleton.id, joints, root };
}

function position(
  actual: IAutoMovieVector3 | undefined,
  x: number,
  y: number,
  z: number,
): void {
  assert.ok(actual, "expected a bone position");
  for (const [axis, value] of [
    ["x", x],
    ["y", y],
    ["z", z],
  ] as const)
    assert.ok(
      Math.abs(actual[axis] - value) <= 1e-12,
      `${axis}: expected ${value}, received ${actual[axis]}`,
    );
}

function backbone(): IAutoMovieSkeleton {
  return {
    id: "backbone",
    bones: [
      link("head", "spine", transform(2)),
      link("spine", "hips", transform(0, 1)),
      link("hips", null, transform(0, 1)),
    ],
  };
}

test("composes a prepared bone's attachment under the actor root", (): void => {
  const hips: IAutoMovieTransform = {
    translation: { x: 1, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const skeleton: IAutoMovieSkeleton = {
    id: "attachment",
    bones: [
      { bone: "hips", parent: null, rest: hips, constraint: null },
      {
        bone: "head",
        parent: "hips",
        rest: { ...hips, translation: { x: 2, y: 1, z: 0 } },
        constraint: null,
      },
    ],
  };
  const rig: IAutoMovieSkeletonPoseResolution.IRig =
    prepareSkeletonPoseResolution(skeleton);
  const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand =
    rig.prepareBones(["head"]);
  const pose: IAutoMoviePose = {
    skeleton: skeleton.id,
    joints: [],
    root: {
      translation: { x: 3, y: -4, z: 6 },
      rotation: YAW,
      scale: { x: 1, y: 1, z: 1 },
    },
  };
  const offset: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 2 },
    rotation: YAW,
    scale: { x: 2, y: 3, z: 4 },
  };

  const attach: (source: IAutoMoviePose) => IAutoMovieTransform =
    prepareResolveAttachment(
      skeleton,
      { parentBone: "head", offset },
      undefined,
      undefined,
      demand,
    );
  const resolved: IAutoMovieTransform = attach(pose);
  assert.ok(vclose(resolved.translation, { x: 5, y: -3, z: 3 }, 1e-12));
  assert.ok(qclose(resolved.rotation, { x: 0, y: 1, z: 0, w: 0 }, 1e-12));
  assert.deepEqual(resolved.scale, { x: 2, y: 3, z: 4 });
  assert.notEqual(resolved.scale, offset.scale);
});

describe("prepareResolveAttachment", () => {
  test("carries the offset in the bone's frame and returns caller-owned scale", () => {
    const skeleton = backbone();
    const offset: IAutoMovieTransform = {
      ...transform(0, 0, 2, YAW),
      scale: { x: 2, y: 3, z: 4 },
    };
    const attach = prepareResolveAttachment(
      skeleton,
      { parentBone: "spine", offset },
    );
    const rest = attach(pose(skeleton));
    position(rest.translation, 0, 2, 2);
    const posed = attach(pose(skeleton, [joint("spine", { twist: 90 })]));
    position(posed.translation, 2, 2, 0);
    position(posed.rotation, 0, 1, 0);
    assert.ok(Math.abs(posed.rotation.w) <= 1e-12);
    assert.deepEqual(posed.scale, { x: 2, y: 3, z: 4 });
    posed.scale.x = 80;
    assert.deepEqual(offset.scale, { x: 2, y: 3, z: 4 });
    assert.deepEqual(rest.scale, { x: 2, y: 3, z: 4 });
  });

  test("uses the clinical rest frame when attached to an articulated hand", () => {
    const skeleton: IAutoMovieSkeleton = {
      id: "arm",
      bones: [
        link("hips", null),
        link("leftUpperArm", "hips"),
        link("leftHand", "leftUpperArm", transform(2)),
      ],
    };
    const attachment = {
      parentBone: "leftHand",
      offset: transform(1),
    } as const;
    const source = pose(skeleton, [joint("leftUpperArm", { abduction: 180 })]);
    const attach = prepareResolveAttachment(
      skeleton,
      attachment,
      HUMANOID_JOINT_AXES,
      HUMANOID_REST_FRAMES,
    );
    position(attach(source).translation, 0, 3, 0);
  });

  test("rejects attachments to missing and unreachable bones", () => {
    const skeleton = backbone();
    skeleton.bones.push(link("leftHand", "leftLowerArm"));
    for (const parentBone of ["leftHand", "rightFoot"] as const) {
      const attach = prepareResolveAttachment(
        skeleton,
        { parentBone, offset: transform() },
      );
      assert.throws(
        () => attach(pose(skeleton)),
        new RegExp(`parent bone "${parentBone}"`),
      );
    }
  });
});
