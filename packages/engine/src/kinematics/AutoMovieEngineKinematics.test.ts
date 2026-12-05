import type {
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
  IAutoMovieVector3,
  IAutoMovieYawPitch,
} from "@automovie/interface";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { qclose } from "../../../../test/src/features/internal/qclose";
import {
  throwsError,
} from "../../../../test/src/features/internal/throwsError";
import { vclose } from "../../../../test/src/features/internal/vclose";
import { assert, describe, test } from "../../../../test/src/support/unit";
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

test("abductionRange widens the upper abduction bound linearly with flexion", (): void => {
  /** Rounding of one interpolation. */
  const ROUNDING: number = 1e-12;

  /** Abduction -10..20, widening to 60 at 90 degrees of flexion. */
  const FLEXED: IAutoMovieJointConstraint = {
    flexion: null,
    abduction: { min: -10, max: 20 },
    abductionFlexed: { flexion: 90, max: 60 },
    twist: null,
  };

  const read = AutoMovieEngineKinematics.prepareAbductionRange(FLEXED);
  const half = read(45);
  assert.equal(
    half !== null && nclose(half.max, 40, ROUNDING) && half.min === -10,
    true,
    "half share",
  );
  assert.deepEqual(read(200)!.max, 60, "a clamped share");
  assert.deepEqual(
    [read(null), read(0)],
    [
      { min: -10, max: 20 },
      { min: -10, max: 20 },
    ],
    "no flexion",
  );
  assert.equal(
    AutoMovieEngineKinematics.prepareAbductionRange({
      ...FLEXED,
      abduction: null,
    })(45) === null &&
      AutoMovieEngineKinematics.prepareAbductionRange({
        ...FLEXED,
        abductionFlexed: null,
      })(45)!.max === 20,
    true,
    "no range or no rule",
  );
});

test("clamps joints using the effective skeleton constraint and axes", (): void => {
  /** A transform at rest. */
  const REST: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };

  /** The axes of a plain right-handed basis, X flexion, Y abduction, Z twist. */
  const VALID: IAutoMovieJointAxes = {
    flexion: { x: 1, y: 0, z: 0 },
    abduction: { x: 0, y: 1, z: 0 },
    twist: { x: 0, y: 0, z: 1 },
  };

  /** A bone with an optional constraint and axes. */
  function bone(
    name: AutoMovieHumanoidBone,
    constraint: IAutoMovieJointConstraint | null,
    axes?: IAutoMovieJointAxes,
  ): IAutoMovieBone {
    return {
      bone: name,
      parent: null,
      rest: REST,
      constraint,
      ...(axes === undefined ? {} : { axes }),
    };
  }

  /** The angles of a joint in the order flexion, abduction, twist. */
  function angles(joint: IAutoMovieJointPose): (number | null)[] {
    return [joint.flexion, joint.abduction, joint.twist];
  }

  /** A joint pose with the given angles. */
  function joint(
    name: AutoMovieHumanoidBone,
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ): IAutoMovieJointPose {
    return { bone: name, flexion, abduction, twist };
  }

  /** A constraint with a flexion interval only. */
  function hinge(range: IAutoMovieAngleRange): IAutoMovieJointConstraint {
    return {
      flexion: range,
      abduction: null,
      twist: null,
    };
  }

  /**
   * The swing-twist gated constraint: flexion and abduction +-30, twist +-15 from
   * rest.
   */
  const GATED: IAutoMovieJointConstraint = {
    flexion: { min: -30, max: 30 },
    abduction: { min: -30, max: 30 },
    twist: { min: -90, max: 90 },
    swingTwist: { twist: { min: -15, max: 15 } },
  };

  const first: IAutoMovieSkeleton = {
    id: "current-rig",
    bones: [
      bone("leftLowerArm", hinge({ min: -10, max: 20 })),
      bone("leftLowerArm", hinge({ min: -40, max: 50 })),
    ],
  };
  assert.deepEqual(
    angles(
      AutoMovieEngineKinematics.prepareClampJointToSkeletonOf(
        "leftLowerArm",
        first,
      )(joint("leftLowerArm", 35, 31, null)),
    ),
    [20, 0, null],
    "the first declaration",
  );
  const sides: IAutoMovieJointPose = joint("rightLowerArm", 7, 31, null);
  const nullFirst: IAutoMovieSkeleton = {
    id: "current-rig",
    bones: [
      bone("rightLowerArm", null),
      bone("rightLowerArm", {
        flexion: { min: -1, max: 1 },
        abduction: { min: -1, max: 1 },
        twist: { min: -1, max: 1 },
      }),
    ],
  };
  assert.deepEqual(
    [{ id: "current-rig", bones: [] }, nullFirst].map(
      (skeleton: IAutoMovieSkeleton): (number | null)[] =>
        angles(
          AutoMovieEngineKinematics.prepareClampJointToSkeletonOf(
            "rightLowerArm",
            skeleton,
          )(sides),
        ),
    ),
    [
      [7, 0, null],
      [7, 0, null],
    ],
    "the hinge fallback",
  );
  const range: IAutoMovieAngleRange = { min: -10, max: 20 };
  const plain: IAutoMovieSkeleton = {
    id: "current-rig",
    bones: [bone("leftLowerArm", hinge(range))],
  };
  function read(): (number | null)[] {
    const clamp = AutoMovieEngineKinematics.prepareClampJointToSkeletonOf(
      "leftLowerArm",
      plain,
    );
    return [35, -40].map(
      (flexion: number): number | null =>
        clamp(joint("leftLowerArm", flexion, null, null)).flexion,
    );
  }
  const before: (number | null)[] = read();
  range.min = -4;
  range.max = 7;
  assert.deepEqual(
    [before, read()],
    [
      [20, -10],
      [7, -4],
    ],
    "bounds mutated between calls",
  );
  const axial: IAutoMovieJointPose = joint("spine", 0, 0, 50);
  const expected: { x: number; y: number; z: number; w: number } = {
    x: 0,
    y: 0,
    z: Math.sin(Math.PI / 24),
    w: Math.cos(Math.PI / 24),
  };
  const compose = AutoMovieEngineKinematics.prepareJointToQuaternion(VALID);
  function clipped(skeleton: IAutoMovieSkeleton): boolean {
    const out: IAutoMovieJointPose =
      AutoMovieEngineKinematics.prepareClampJointToSkeletonOf(
        "spine",
        skeleton,
      )(axial);
    return (
      nclose(out.flexion!, 0, 1e-9) &&
      nclose(out.abduction!, 0, 1e-9) &&
      nclose(out.twist!, 15, 1e-9) &&
      qclose(
        compose(out),
        expected,
        1e-9,
      )
    );
  }
  const zeroFlexion: IAutoMovieJointAxes = {
    ...VALID,
    flexion: { x: 0, y: 0, z: 0 },
  };
  const current: IAutoMovieBone = bone("spine", GATED, VALID);
  const changing: IAutoMovieSkeleton = { id: "current-rig", bones: [current] };
  function refused(skeleton: IAutoMovieSkeleton): boolean {
    return throwsError(
      (): IAutoMovieJointPose =>
        AutoMovieEngineKinematics.prepareClampJointToSkeletonOf(
          "spine",
          skeleton,
        )(axial),
      "axes.flexion",
    );
  }
  const results: boolean[] = [
    clipped({
      id: "current-rig",
      bones: [
        bone("spine", GATED, zeroFlexion),
        bone("spine", GATED, VALID),
        bone("spine", GATED),
      ],
    }),
    refused({
      id: "current-rig",
      bones: [
        bone("spine", GATED, VALID),
        bone("spine", GATED, zeroFlexion),
        bone("spine", GATED),
      ],
    }),
    clipped(changing),
  ];
  current.axes = zeroFlexion;
  results.push(refused(changing));
  current.axes = { ...VALID };
  results.push(clipped(changing));
  assert.deepEqual(
    results,
    [
    true,
    true,
    true,
    true,
    true,
  ],
    "gated axial clip and axes",
  );
  const hips: IAutoMovieJointPose = joint("hips", 5, 999, null);
  assert.equal(
    AutoMovieEngineKinematics.prepareClampJointToSkeletonOf("hips", {
      id: "current-rig",
      bones: [bone("hips", null, zeroFlexion)],
    })(hips) === hips,
    true,
    "an unconstrained joint is returned as is",
  );
});

test("reports per-axis limit faults and total overshoot", (): void => {
  const constraint: IAutoMovieJointConstraint = {
    flexion: { min: -10, max: 20 },
    abduction: { min: 0, max: 30 },
    twist: null,
  };
  const report = AutoMovieEngineKinematics.prepareScanJointRom(
    "leftUpperArm",
    constraint,
  );
  const overshoot = AutoMovieEngineKinematics.prepareJointRomOvershoot(
    "leftUpperArm",
    constraint,
  );
  function pose(
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ): IAutoMovieJointPose {
    return {
      bone: "leftUpperArm",
      flexion,
      abduction,
      twist,
    };
  }
  function scan(
    joint: IAutoMovieJointPose,
  ): [string, number, number | undefined][] {
    const faults: [string, number, number | undefined][] = [];
    report(joint, (part, actual, excess) => {
      faults.push([part, actual, excess]);
    });
    return faults;
  }
  assert.deepEqual(scan(pose(5, 10, 0)), [], "inside");
  assert.deepEqual(scan(pose(null, null, null)), [], "rest");
  assert.deepEqual(
    scan(pose(50, -5, 7)),
    [
    ["flexion", 50, 30],
    ["abduction", -5, 5],
    ["twist", 7, 7],
  ],
    "faults",
  );
  assert.deepEqual(overshoot(pose(50, -5, 7)), 42, "sum");
});

test("computes the angle of composed orthogonal swings", (): void => {
  assert.equal(
    nclose(AutoMovieEngineKinematics.swingConeAngle(90, 0), 90, 1e-12),
    true,
    "one axis",
  );
  assert.equal(
    nclose(AutoMovieEngineKinematics.swingConeAngle(90, 90), 120, 1e-12),
    true,
    "both axes",
  );
  assert.deepEqual(
    AutoMovieEngineKinematics.swingConeAngle(0, 0),
    0,
    "no swing",
  );
});

test("actual surface field demands retain the same rigid bone-local placement", (): void => {
  const half: number = Math.SQRT1_2;
  const rotation: IAutoMovieQuaternion = { x: 0, y: half, z: 0, w: half };
  const origin: IAutoMovieVector3 = { x: 10, y: 20, z: 30 };
  const bone: Parameters<ReturnType<typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace>>[0] = {
    worldPosition: origin,
    worldRotation: rotation,
  };
  const local: IAutoMovieVector3 = { x: 2, y: 3, z: 4 };
  const frame: IAutoMovieHumanoidSurfaces.IFrame = {
    bone: "head",
    point: local,
    normal: { x: 1, y: 0, z: 0 },
    forward: { x: 0, y: 0, z: 1 },
  };
  const pairFrame: IAutoMovieHumanoidSurfaces.IFrame = {
    ...frame,
    get forward(): never {
      throw new Error("point/normal does not demand forward");
    },
  };
  const pointFrame: IAutoMovieHumanoidSurfaces.IFrame = {
    ...frame,
    get normal(): never {
      throw new Error("point does not demand normal");
    },
    get forward(): never {
      throw new Error("point does not demand forward");
    },
  };
  const normalFrame: IAutoMovieHumanoidSurfaces.IFrame = {
    ...frame,
    get point(): never {
      throw new Error("normal does not demand point");
    },
    get forward(): never {
      throw new Error("normal does not demand forward");
    },
  };
  const normalBone: Parameters<ReturnType<typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace>>[0] = {
    worldRotation: rotation,
    get worldPosition(): never {
      throw new Error("normal does not demand parent position");
    },
  };
  const readNormal = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfaceNormal(
    normalFrame,
  );
  const readPair = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal(
    pairFrame,
  );
  const normal: IAutoMovieVector3 = readNormal(normalBone);
  const complete = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(frame)(
    bone,
  );
  const pair = readPair(bone);
  const point: IAutoMovieVector3 = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(pointFrame)(
    bone,
  );
  const expected: IAutoMovieVector3 = { x: 14, y: 23, z: 28 };
  assert.equal(
    vclose(complete.point, expected, 1e-12) && vclose(pair.point, expected, 1e-12) && vclose(point, expected, 1e-12) &&
    vclose(complete.normal, { x: 0, y: 0, z: -1 }, 1e-12) && vclose(pair.normal, { x: 0, y: 0, z: -1 }, 1e-12) &&
    vclose(normal, { x: 0, y: 0, z: -1 }, 1e-12) &&
    complete.forward !== undefined && vclose(complete.forward, { x: 1, y: 0, z: 0 }, 1e-12),
    true,
    "actual surface fields follow the literal Y90 rigid transform",
  );
  assert.deepEqual(
    Object.keys(pair),
    ["point", "normal"],
    "the demanded pair owns only point and normal",
  );
  pair.point.x = 777;
  pair.normal.y = 888;
  normal.y = 555;
  complete.forward!.z = 999;
  const again = readPair(bone);
  const normalAgain: IAutoMovieVector3 = readNormal(normalBone);
  assert.equal(
    again !== pair && again.point !== pair.point && again.normal !== pair.normal && point !== local &&
    normalAgain !== normal && normalAgain !== frame.normal && normalAgain !== again.normal &&
    vclose(normalAgain, { x: 0, y: 0, z: -1 }, 1e-12) && Object.is(normal.y, 555) &&
    vclose(again.point, expected, 1e-12) && vclose(again.normal, { x: 0, y: 0, z: -1 }, 1e-12) &&
    Object.is(pair.point.x, 777) && Object.is(pair.normal.y, 888) && Object.is(complete.forward!.z, 999) &&
    vclose(local, { x: 2, y: 3, z: 4 }, 0) && vclose(frame.normal, { x: 1, y: 0, z: 0 }, 0) &&
    vclose(frame.forward!, { x: 0, y: 0, z: 1 }, 0),
    true,
    "every placement owns its wrapper and nested values without repairing earlier outputs",
  );
  rotation.y = 0;
  rotation.w = 1;
  origin.x = -3;
  const moved = readPair(bone);
  assert.equal(
    vclose(moved.point, { x: -1, y: 23, z: 34 }, 1e-12) && vclose(moved.normal, { x: 1, y: 0, z: 0 }, 1e-12) &&
    vclose(again.point, expected, 1e-12) && vclose(normalAgain, { x: 0, y: 0, z: -1 }, 1e-12) &&
    vclose(readNormal(normalBone), { x: 1, y: 0, z: 0 }, 1e-12),
    true,
    "same-object current bone changes cannot replay a previous placed surface",
  );
});
