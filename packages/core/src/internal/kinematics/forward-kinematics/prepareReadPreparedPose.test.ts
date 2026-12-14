import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { BONE_INDEX } from "../../skeleton-bones/BONE_INDEX";
import type { IPreparedPoseReading } from "./IPreparedPoseReading";
import type { IPreparedRigJoint } from "./IPreparedRigJoint";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { createIdentityArticulations } from "./createIdentityArticulations";
import { indexSkeletonTopology } from "./indexSkeletonTopology";
import { prepareComposePreparedPose } from "./prepareComposePreparedPose";
import { preparePoseBones } from "./preparePoseBones";
import { prepareReadPoseChannels } from "./prepareReadPoseChannels";
import { prepareReadPreparedPose } from "./prepareReadPreparedPose";
import { prepareSkeletonRig } from "./prepareSkeletonRig";

function link(
  bone: AutoMovieHumanoidBone,
  parent: AutoMovieHumanoidBone | null,
  x: number,
  y: number,
): IAutoMovieBone {
  return {
    bone,
    parent,
    rest: {
      translation: { x, y, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    constraint: null,
  };
}

// hips(0,1) → spine(0,1) → head(2,0); hips → leftHand(-3,0); jaw unreachable.
const BODY: IAutoMovieSkeleton = {
  id: "rig",
  bones: [
    link("head", "spine", 2, 0),
    link("hips", null, 0, 1),
    link("leftHand", "hips", -3, 0),
    link("spine", "hips", 0, 1),
    link("jaw", "jaw", 0, 0),
  ],
};

function rigOf(skeleton: IAutoMovieSkeleton = BODY): IPreparedSkeletonRig {
  return prepareSkeletonRig(skeleton, undefined, undefined, indexSkeletonTopology(skeleton));
}

describe("prepareReadPreparedPose", () => {
  const rig: IPreparedSkeletonRig = rigOf();
  const reading = prepareReadPreparedPose(rig)(prepareComposePreparedPose(rig)(createIdentityArticulations(4), null));

  test("converts only the rotations in each demand on a frozen pose", () => {
    const converted: number[] = [];
    const traced: IPreparedSkeletonRig = {
      ...rig,
      joints: rig.joints.map((joint: IPreparedRigJoint): IPreparedRigJoint => ({
        ...joint,
        admitInto: (...args: Parameters<IPreparedRigJoint["admitInto"]>): void => {
          converted.push(joint.row);
          joint.admitInto(...args);
        },
      })),
    };
    const inputs: IAutoMovieJointPose[] = (
      ["head", "hips", "leftHand", "spine", "head"] as const
    ).map((bone: AutoMovieHumanoidBone): IAutoMovieJointPose => ({
      bone,
      flexion: bone === "head" ? 45 : null,
      abduction: null,
      twist: null,
    }));
    inputs[3]!.twist = 90;
    inputs[4]!.flexion = null;
    const offset: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
    const pose: IAutoMoviePose = {
      skeleton: BODY.id,
      root: {
        translation: offset,
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      joints: inputs,
    };
    const seen: IPreparedPoseReading = prepareReadPoseChannels(traced)(pose);
    const head: number = seen.index("head");
    const hand: number = seen.index("leftHand");
    const hips: number = seen.index("hips");
    const spine: number = seen.index("spine");
    offset.x = 100;
    inputs[1]!.flexion = 90;
    inputs[4]!.flexion = 90;
    assert.deepEqual(converted, []);
    const point: IAutoMovieVector3 = seen.position(head, { x: 0, y: 0, z: 0 });
    // A picometre covers the roundoff of three metre-scale links.
    assert.ok(nclose(point.x, 1, 1e-12) && nclose(point.y, 4, 1e-12) &&
      nclose(point.z, 1, 1e-12));
    assert.deepEqual(converted.splice(0), [hips, spine]);
    const turn: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 0 };
    seen.rotation(hand, turn);
    assert.deepEqual(converted.splice(0), [hips, hand]);
    seen.bone(hand).worldPosition.x = 100;
    assert.deepEqual(converted.splice(0), [hips, hand]);
    seen.rotation(head, turn);
    // The quarter turn survives three quaternion products to 1e-12.
    assert.ok(nclose(turn.w, Math.SQRT1_2, 1e-12));
    assert.deepEqual(converted.splice(0), [hips, spine, head]);
    const both: ReturnType<typeof preparePoseBones> =
      preparePoseBones(traced, ["head", "leftHand"]);
    assert.ok(nclose(both.read(seen)[BONE_INDEX.leftHand]!.worldPosition.x, -2, 1e-12));
    assert.deepEqual(converted, [hips, hand, spine, head]);
  });

  test("owns itself and its rig", () => {
    assert.equal(reading.owner, reading);
    assert.equal(reading.rig, rig);
  });

  test("indexes a resolved bone's row and gives -1 for a bone outside the rig", () => {
    assert.ok(reading.index("head") >= 0);
    assert.equal(reading.index("leftFoot"), -1);
  });

  test("writes a row's world position and rotation into the caller's objects", () => {
    const head: number = reading.index("head");
    const into = { x: 9, y: 9, z: 9 };
    assert.equal(reading.position(head, into), into);
    assert.deepEqual(into, { x: 2, y: 2, z: 0 });
    const turned = { x: 9, y: 9, z: 9, w: 9 };
    assert.equal(reading.rotation(head, turned), turned);
    assert.deepEqual(turned, { x: 0, y: 0, z: 0, w: 1 });
  });

  test("reads one bone by row and every bone by canonical index", () => {
    const head = reading.bone(reading.index("head"));
    assert.equal(head.bone, "head");
    assert.deepEqual(head.worldPosition, { x: 2, y: 2, z: 0 });
    const map = reading.map();
    assert.deepEqual(map[BONE_INDEX.leftHand]!.worldPosition, { x: -3, y: 1, z: 0 });
    assert.deepEqual(map[BONE_INDEX.spine]!.worldPosition, { x: 0, y: 2, z: 0 });
    assert.equal(map[BONE_INDEX.leftFoot], undefined);
  });

  test("refuses a row outside the rig", () => {
    assert.throws(() => reading.bone(-1), /A reading has no bone row -1/);
    assert.throws(() => reading.position(rig.tables.count, { x: 0, y: 0, z: 0 }), RangeError);
  });
});
