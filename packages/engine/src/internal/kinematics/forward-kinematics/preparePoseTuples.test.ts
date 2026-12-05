import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMoviePose,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieTransform,
} from "@automovie/interface";

import { qclose } from "../../../../../../test/src/features/internal/qclose";
import { vclose } from "../../../../../../test/src/features/internal/vclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineSkeletonPose,
} from "../../../index";
import { preparePoseTuples } from "./preparePoseTuples";
import { prepareSkeletonRig } from "./prepareSkeletonRig";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const { hips, spine, head, leftHand, jaw } = AutoMovieEngineBoneIndex;

function transform(x = 0, y = 0, z = 0): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: { ...IDENTITY },
    scale: { x: 1, y: 1, z: 1 },
  };
}

function link(
  bone: AutoMovieHumanoidBone,
  parent: AutoMovieHumanoidBone | null,
  rest: IAutoMovieTransform,
): IAutoMovieBone {
  return { bone, parent, rest, constraint: null };
}

function skeleton(): IAutoMovieSkeleton {
  return {
    id: "tuple-reader",
    bones: [
      link("head", "spine", transform(2)),
      link("hips", null, transform(0, 1)),
      link("leftHand", "hips", transform(-3)),
      link("spine", "hips", transform(0, 1)),
      link("jaw", "jaw", transform(0, 0, 1)),
    ],
  };
}

// Exercise malformed external coordinates at the arithmetic boundary.
function refusedCoordinate(refusal: Error): number {
  return {
    [Symbol.toPrimitive](): never {
      throw refusal;
    },
  } as unknown as number;
}

describe("preparePoseTuples", () => {
  test("projects deduplicated endpoints by bone index under the supplied root", () => {
    const body: IAutoMovieSkeleton = skeleton();
    const rig = prepareSkeletonRig(
      body,
      undefined,
      undefined,
      AutoMovieEngineKinematics.indexSkeletonTopology(body),
    );
    const prepare = preparePoseTuples(rig, ["head", "leftHand", "head", "jaw"]);
    const bones = prepare({ spine: [null, null, 90] })({
      skeleton: body.id,
      root: transform(7, -2, 4),
    });

    assert.deepEqual(Object.keys(bones), [String(head), String(leftHand)]);
    assert.equal(bones.length, leftHand + 1);
    assert.equal(bones[head]?.bone, "head");
    assert.equal(bones[leftHand]?.bone, "leftHand");
    assert.equal(bones[hips], undefined);
    assert.equal(bones[spine], undefined);
    assert.equal(bones[jaw], undefined);
    assert.ok(vclose(bones[head]!.worldPosition, { x: 7, y: 0, z: 2 }, 1e-12));
    assert.ok(vclose(bones[leftHand]!.worldPosition, { x: 4, y: -1, z: 4 }, 1e-12));
  });

  test("keeps the public rig's traversal rows distinct from canonical bone slots", () => {
    const body: IAutoMovieSkeleton = skeleton();
    const rig = AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(body);
    const root = { skeleton: body.id, root: null };
    const rest = { ...root, joints: [] };
    const reading = rig.read(rest);

    assert.deepEqual(
      (["hips", "leftHand", "spine", "head", "jaw"] as const).map(reading.index),
      [0, 1, 2, 3, -1],
    );
    assert.equal(reading.bone(1).bone, "leftHand");
    assert.equal(reading.bone(3).bone, "head");
    assert.deepEqual(
      rig.prepareBones(["head", "leftHand", "head"]).resolve(rest).map(({ bone }) => bone),
      ["leftHand", "head"],
    );
    assert.deepEqual(
      Object.keys(rig.prepareTuples()({})(root)),
      [hips, spine, head, leftHand].map(String),
    );
    assert.deepEqual(rig.prepareTuples([])({})(root), []);
  });

  test("reads clinical flexion, abduction and twist in tuple order", () => {
    const body: IAutoMovieSkeleton = skeleton();
    const rig = AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(body);
    const prepare = rig.prepareTuples(["spine"]);
    const quarter = Math.SQRT1_2;
    const examples = [
      { tuple: [90, null, null], rotation: { x: quarter, y: 0, z: 0, w: quarter } },
      { tuple: [null, 90, null], rotation: { x: 0, y: 0, z: quarter, w: quarter } },
      { tuple: [null, null, 90], rotation: { x: 0, y: quarter, z: 0, w: quarter } },
    ] as const;

    for (const { tuple, rotation } of examples) {
      const bones = prepare({ spine: tuple })({ skeleton: body.id, root: null });
      assert.ok(qclose(bones[spine]!.localRotation, rotation, 1e-12));
    }
  });

  test("delivers a demanded joint's refusal at root read time and never converts a pruned joint", () => {
    const body: IAutoMovieSkeleton = skeleton();
    const rig = AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(
      body,
      undefined,
      {
        leftHand: { flexion: { sign: 1, neutral: 8 } },
        spine: { flexion: { sign: 1, neutral: 12 } },
      },
    );
    const prepare = rig.prepareTuples(["head"]);
    const prunedRefusal = new TypeError("Malformed hand coordinate");
    const neededRefusal = new TypeError("Malformed spine coordinate");
    const hand = [refusedCoordinate(prunedRefusal), null, null] as const;
    const trunk = [refusedCoordinate(neededRefusal), null, null] as const;
    let rootReads = 0;
    const at: Omit<IAutoMoviePose, "joints"> = {
      skeleton: body.id,
      get root(): IAutoMovieTransform {
        ++rootReads;
        return transform(3);
      },
    };

    const prunedFirst = prepare({ leftHand: hand, spine: trunk });
    const neededFirst = prepare({ spine: trunk, leftHand: hand });
    assert.throws(() => prunedFirst(at), (error) => error === neededRefusal);
    assert.throws(() => neededFirst(at), (error) => error === neededRefusal);
    assert.equal(rootReads, 0);

    const good = prepare({ spine: [null, null, 90] })(at);
    assert.ok(vclose(good[head]!.worldPosition, { x: 3, y: 2, z: -2 }, 1e-12));
    assert.equal(rootReads, 1);
  });

  test("captures tuple values and gives each root query independent records", () => {
    const body: IAutoMovieSkeleton = skeleton();
    const rig = AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(body);
    const angles: [null, null, number] = [null, null, 90];
    const read: IAutoMovieSkeletonPoseResolution.ITupleRead =
      rig.prepareTuples(["head"])({ spine: angles });
    angles[2] = -90;

    const first = read({ skeleton: body.id, root: transform(3) });
    const firstHead = first[head]!;
    assert.ok(vclose(firstHead.worldPosition, { x: 3, y: 2, z: -2 }, 1e-12));
    firstHead.worldPosition.x = 99;
    firstHead.worldRotation.w = 99;
    firstHead.localRotation.w = 99;

    const second = read({ skeleton: body.id, root: transform(-4) });
    const secondHead = second[head]!;
    assert.notEqual(second, first);
    assert.notEqual(secondHead, firstHead);
    assert.notEqual(secondHead.worldPosition, firstHead.worldPosition);
    assert.notEqual(secondHead.worldRotation, firstHead.worldRotation);
    assert.notEqual(secondHead.localRotation, firstHead.localRotation);
    assert.ok(vclose(secondHead.worldPosition, { x: -4, y: 2, z: -2 }, 1e-12));
    assert.ok(qclose(secondHead.localRotation, IDENTITY, 1e-12));
    assert.ok(
      qclose(
        secondHead.worldRotation,
        { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
        1e-12,
      ),
    );
  });
});
