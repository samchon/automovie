import type {
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
  IAutoMovieYawPitch,
} from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineBoneIndex, AutoMovieEngineKinematics } from "../index";

const REST: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};
const AXES: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};

function bone(
  name: IAutoMovieBone["bone"],
  parent: IAutoMovieBone["parent"],
  properties: Partial<Pick<IAutoMovieBone, "axes" | "constraint">> = {},
): IAutoMovieBone {
  return { bone: name, parent, rest: REST, constraint: null, ...properties };
}

describe("indexSkeletonTopology", () => {
  test("traverses root-connected bones in parent-first order", () => {
    const skeleton: IAutoMovieSkeleton = {
      id: "addresses",
      bones: [
        bone("chest", "spine"),
        bone("spine", "hips"),
        bone("hips", null),
        bone("leftHand", "leftLowerArm"),
        bone("jaw", "head"),
        bone("head", "jaw"),
      ],
    };
    const index = AutoMovieEngineKinematics.indexSkeletonTopology(skeleton);
    assert.deepEqual(index.reachableBones, ["hips", "spine", "chest"]);
    assert.equal(
      index.children[AutoMovieEngineBoneIndex.hips]?.[0]?.bone,
      "spine",
    );
    skeleton.bones.push(bone("neck", "chest"));
    assert.deepEqual(index.reachableBones, ["hips", "spine", "chest"]);
    assert.deepEqual(
      AutoMovieEngineKinematics.indexSkeletonTopology(skeleton).reachableBones,
      ["hips", "spine", "chest", "neck"],
    );
    assert.deepEqual(
      AutoMovieEngineKinematics.indexSkeletonTopology({
        id: skeleton.id,
        bones: [bone("jaw", "head"), bone("head", "jaw")],
      }).reachableBones,
      [],
    );
  });

  test("rejects a repeated bone address", () => {
    assert.throws(
      () =>
        AutoMovieEngineKinematics.indexSkeletonTopology({
          id: "duplicate",
          bones: [bone("hips", null), bone("hips", "hips")],
        }),
      /duplicate bone "hips"/,
    );
  });
});

describe("skeletonJointAxes", () => {
  test("merges declarations over host defaults without changing the host", () => {
    const authored: IAutoMovieJointAxes = {
      ...AXES,
      flexion: { x: -1, y: 0, z: 0 },
    };
    const host = { hips: AXES, spine: AXES };
    const skeleton: IAutoMovieSkeleton = {
      id: "axes",
      bones: [
        bone("hips", null),
        bone("spine", "hips", { axes: authored }),
        bone("chest", "spine", { axes: authored }),
      ],
    };
    assert.deepEqual(
      AutoMovieEngineKinematics.skeletonJointAxes(skeleton, host),
      {
        hips: AXES,
        spine: authored,
        chest: authored,
      },
    );
    assert.deepEqual(host, { hips: AXES, spine: AXES });
  });

  test("reuses the host table when the skeleton declares no axes", () => {
    const skeleton: IAutoMovieSkeleton = {
      id: "default",
      bones: [bone("hips", null)],
    };
    const host = { hips: AXES };
    assert.equal(
      AutoMovieEngineKinematics.skeletonJointAxes(skeleton, host),
      host,
    );
    assert.deepEqual(AutoMovieEngineKinematics.skeletonJointAxes(skeleton), {});
  });
});

describe("joint axes admission", () => {
  test("normalizes scaled directions and reads changed axes and metadata", () => {
    const axes: IAutoMovieJointAxes = {
      flexion: { x: 2, y: 0, z: 0 },
      abduction: { x: 0, y: 4, z: 0 },
      twist: { x: 0, y: 0, z: 8 },
      twistPlacement: "distal",
      rotationOrder: "flexion-abduction-twist",
    };
    assert.deepEqual(
      AutoMovieEngineKinematics.validateJointAxesBasis(axes, "arm"),
      [],
    );
    assert.deepEqual(
      AutoMovieEngineKinematics.normalizeJointAxes(axes, "arm"),
      {
        ...AXES,
        twistPlacement: "distal",
        rotationOrder: "flexion-abduction-twist",
      },
    );
    axes.twist.z = -8;
    delete axes.twistPlacement;
    delete axes.rotationOrder;
    assert.deepEqual(
      AutoMovieEngineKinematics.normalizeJointAxes(axes, "arm"),
      {
        ...AXES,
        twist: { x: 0, y: 0, z: -1 },
      },
    );
    axes.twist.z = 0;
    assert.throws(
      () => AutoMovieEngineKinematics.normalizeJointAxes(axes, "wrist"),
      /wrist\.twist/,
    );
  });

  const refused: readonly {
    name: string;
    axes: IAutoMovieJointAxes;
    field: string;
  }[] = [
    {
      name: "zero direction",
      axes: { ...AXES, flexion: REST.translation },
      field: "flexion",
    },
    {
      name: "skewed direction",
      axes: { ...AXES, twist: { x: 1, y: 0, z: 1 } },
      field: "twist",
    },
    {
      name: "proximal twist with the fixed rotation order",
      axes: {
        ...AXES,
        twistPlacement: "proximal",
        rotationOrder: "flexion-abduction-twist",
      },
      field: "twistPlacement",
    },
  ];
  for (const { name, axes, field } of refused)
    test(`locates a ${name}`, () => {
      assert.deepEqual(
        AutoMovieEngineKinematics.validateJointAxesBasis(axes, "arm").map(
          ({ path }) => path,
        ),
        [`arm.${field}`],
      );
    });
});

describe("pose joint channels", () => {
  test("indexes the last joint at a bone and gives null channels zero", () => {
    const joints: IAutoMovieJointPose[] = [
      { bone: "hips", flexion: 42, abduction: 0, twist: 0 },
      { bone: "spine", flexion: null, abduction: -5, twist: null },
      { bone: "hips", flexion: 6, abduction: 7, twist: 8 },
    ];
    const pose = { skeleton: "channels", root: null, joints };
    const table = AutoMovieEngineKinematics.indexPoseJoints(pose);
    assert.deepEqual(table[AutoMovieEngineBoneIndex.hips], [6, 7, 8]);
    assert.deepEqual(table[AutoMovieEngineBoneIndex.spine], [0, -5, 0]);
    assert.equal(table[AutoMovieEngineBoneIndex.chest], undefined);
    table[AutoMovieEngineBoneIndex.hips]![0] = 100;
    assert.deepEqual(
      AutoMovieEngineKinematics.indexPoseJoints(pose)[
        AutoMovieEngineBoneIndex.hips
      ],
      [6, 7, 8],
    );
  });

  test("uses each bone's frame and distinguishes ball channels from locked axes", () => {
    const constraint: IAutoMovieJointConstraint = {
      flexion: { min: -90, max: 90 },
      abduction: { min: -90, max: 90 },
      twist: { min: -90, max: 90 },
    };
    const { hips, spine, leftLowerLeg } = AutoMovieEngineBoneIndex;
    const codec = AutoMovieEngineKinematics.preparePoseJointCodec({
      skeleton: {
        id: "channels",
        bones: [
          bone("hips", null, { constraint }),
          bone("spine", "hips", {
            constraint: { ...constraint, twist: { min: 0, max: 0 } },
          }),
        ],
      },
      restFrames: { hips: { flexion: { sign: -1, neutral: 10 } } },
    });
    const quarterTurn = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };
    const angles = codec.angles(hips, quarterTurn);
    assert.ok(Math.abs(angles[0] + 80) <= 1e-9);
    assert.ok(Math.abs(angles[1]) <= 1e-9);
    assert.ok(Math.abs(angles[2]) <= 1e-9);
    const rotation = codec.rotation(hips, [-80, 0, 0]);
    assert.ok(Math.abs(rotation.x - quarterTurn.x) <= 1e-12);
    assert.ok(Math.abs(rotation.w - quarterTurn.w) <= 1e-12);
    assert.equal(codec.ball(hips), true);
    assert.equal(codec.ball(spine), false);
    assert.equal(
      AutoMovieEngineKinematics.preparePoseJointCodec().ball(leftLowerLeg),
      true,
    );
  });
});

describe("aimYawPitch", () => {
  const cases: readonly {
    name: string;
    target: IAutoMovieTransform["translation"];
    facing: number;
    expected: IAutoMovieYawPitch;
  }[] = [
    {
      name: "straight ahead",
      target: { x: 0, y: 0, z: 2 },
      facing: 0,
      expected: { yawDeg: 0, pitchDeg: 0 },
    },
    {
      name: "up and to the right",
      target: { x: 2, y: 2, z: 0 },
      facing: 0,
      expected: { yawDeg: 90, pitchDeg: 45 },
    },
    {
      name: "directly above",
      target: { x: 0, y: 2, z: 0 },
      facing: 0,
      expected: { yawDeg: 0, pitchDeg: 90 },
    },
    {
      name: "left in the actor frame",
      target: { x: 0, y: 0, z: 2 },
      facing: 90,
      expected: { yawDeg: -90, pitchDeg: 0 },
    },
    {
      name: "coincident with the actor",
      target: REST.translation,
      facing: 90,
      expected: { yawDeg: 0, pitchDeg: 0 },
    },
  ];
  for (const { name, target, facing, expected } of cases)
    test(`aims ${name}`, () => {
      const angles = AutoMovieEngineKinematics.aimYawPitch(
        REST.translation,
        target,
        facing,
      );
      assert.ok(Math.abs(angles.yawDeg - expected.yawDeg) <= 1e-9);
      assert.ok(Math.abs(angles.pitchDeg - expected.pitchDeg) <= 1e-9);
    });
});

describe("prepareSolveTwoBoneIK", () => {
  test("finds triangle angles and clamps to the folded or extended shell", () => {
    const solve = AutoMovieEngineKinematics.prepareSolveTwoBoneIK(3, 4);
    const right = solve(5);
    assert.ok(Math.abs(right.bend - 90) <= 1e-9);
    assert.ok(
      Math.abs(right.lift - (Math.atan2(4, 3) * 180) / Math.PI) <= 1e-9,
    );
    assert.equal(right.clamped, false);
    assert.deepEqual(solve(7), { bend: 180, lift: 0, clamped: false });
    assert.deepEqual(solve(8), { bend: 180, lift: 0, clamped: true });
    assert.deepEqual(solve(1), { bend: 0, lift: 180, clamped: false });
    assert.deepEqual(solve(0), { bend: 0, lift: 180, clamped: true });
    assert.throws(() => solve(-1), /distance/i);
    assert.throws(
      () => AutoMovieEngineKinematics.prepareSolveTwoBoneIK(0, 4),
      /upper length/,
    );
  });
});
