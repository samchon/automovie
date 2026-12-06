import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HUMANOID_REST_FRAMES } from "../../humanoid-rom/HUMANOID_REST_FRAMES";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { BONE_INDEX } from "../../skeleton-bones/BONE_INDEX";
import { DEFAULT_JOINT_AXES } from "../joint-axes/DEFAULT_JOINT_AXES";
import { HUMANOID_JOINT_AXES } from "../joint-axes/HUMANOID_JOINT_AXES";
import { indexSkeletonTopology } from "./indexSkeletonTopology";
import { prepareAdmitPreparedSkeletonPoseSource } from "./prepareAdmitPreparedSkeletonPoseSource";
import { preparePoseResolution } from "./preparePoseResolution";
import { prepareRigNeutralChildDirection } from "./prepareRigNeutralChildDirection";
import { prepareSkeletonPoseResolution } from "./prepareSkeletonPoseResolution";
import { preparedSkeletonRest } from "./preparedSkeletonRest";

// The canonical-index reader the public `prepareResolvePoseMap` returns.
function prepareResolvePoseMap(
  skeleton: IAutoMovieSkeleton,
  requested: readonly AutoMovieHumanoidBone[],
): (pose: IAutoMoviePose) => IAutoMovieResolvedBone[] {
  return preparePoseResolution(
    skeleton,
    undefined,
    undefined,
    indexSkeletonTopology(skeleton),
    requested,
    true,
  );
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const YAW: IAutoMovieQuaternion = {
  x: 0,
  y: Math.SQRT1_2,
  z: 0,
  w: Math.SQRT1_2,
};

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


describe("prepareSkeletonPoseResolution", () => {
  test("binds an exact neutral child direction only on the original reader", () => {
    const skeleton = backbone();
    skeleton.bones[1]!.rest.rotation = { ...YAW };
    const rig = prepareSkeletonPoseResolution(skeleton);
    const bones = rig.prepareBones(["spine", "head"]);
    // Direction binding must use the captured table even when the caller edits the source.
    skeleton.bones[0]!.rest.translation.x += 2;
    const bind = prepareRigNeutralChildDirection;
    const direction = bind(rig, "spine", "head");
    assert.ok(direction);
    for (const angles of [joint("spine", { flexion: 18, abduction: -13, twist: 7 }), joint("spine", {})]) {
      const placed = bones.map(pose(skeleton, [angles]));
      const parent = placed[BONE_INDEX.spine]!.worldPosition;
      const child = placed[BONE_INDEX.head]!.worldPosition;
      assert.deepEqual(direction(angles), {
        x: child.x - parent.x,
        y: child.y - parent.y,
        z: child.z - parent.z,
      });
    }
    assert.equal(bind(rig, "hips", "head"), undefined);
    assert.equal(bind({ ...rig }, "spine", "head"), undefined);
    const prepareBones = rig.prepareBones;
    rig.prepareBones = (names) => prepareBones(names);
    assert.equal(bind(rig, "spine", "head"), undefined);
  });

  test("applies parent rotation before the actor's root placement", () => {
    const skeleton = backbone();
    const rig =
      prepareSkeletonPoseResolution(skeleton);
    const rest = rig.resolve(pose(skeleton));
    assert.deepEqual(
      rest.map(({ bone }) => bone),
      ["hips", "spine", "head"],
    );
    position(rest[0]!.worldPosition, 0, 1, 0);
    position(rest[2]!.worldPosition, 2, 2, 0);
    const [head] = rig
      .prepareBones(["head"])
      .resolve(pose(skeleton, [joint("spine", { twist: 90 })], transform(3)));
    position(head?.worldPosition, 3, 2, -2);
    position(head?.worldRotation, 0, Math.SQRT1_2, 0);
    assert.ok(Math.abs(head!.worldRotation.w - Math.SQRT1_2) <= 1e-12);
  });

  test("honors supplied flexion axes when resolving a bone", () => {
    const skeleton = backbone();
    skeleton.bones.push(link("leftUpperArm", "spine"));
    const arm = pose(skeleton, [joint("leftUpperArm", { flexion: 90 })]);
    const defaultRig =
      prepareSkeletonPoseResolution(skeleton);
    const humanoidRig = prepareSkeletonPoseResolution(
      skeleton,
      {
        // A flexion axis along +Y turns flexion 90° into a quarter turn about Y.
        leftUpperArm: {
          flexion: { x: 0, y: 1, z: 0 },
          abduction: { x: 0, y: 0, z: 1 },
          twist: { x: 1, y: 0, z: 0 },
        },
      },
    );
    const slot = BONE_INDEX.leftUpperArm;
    const defaultRotation = defaultRig.resolveMap(arm)[slot]?.localRotation;
    const humanoidRotation = humanoidRig.resolveMap(arm)[slot]?.localRotation;
    position(defaultRotation, Math.SQRT1_2, 0, 0);
    position(humanoidRotation, 0, Math.SQRT1_2, 0);
    assert.ok(Math.abs(defaultRotation!.w - Math.SQRT1_2) <= 1e-12);
    assert.ok(Math.abs(humanoidRotation!.w - Math.SQRT1_2) <= 1e-12);
  });

  test("retains independent roots in reentrant demand reads", () => {
    const skeleton = backbone();
    const rig =
      prepareSkeletonPoseResolution(skeleton);
    const demand = rig.prepareBones(["head"]);
    let nested: IAutoMovieResolvedBone | undefined;
    const outer: IAutoMoviePose = {
      ...pose(skeleton),
      get root(): IAutoMovieTransform {
        [nested] = demand.resolve(pose(skeleton, [], transform(-4)));
        return transform(3);
      },
    };
    const [head] = demand.resolve(outer);
    position(nested?.worldPosition, -2, 2, 0);
    position(head?.worldPosition, 5, 2, 0);
  });

  test("reads disjoint endpoint demands in either pose order", () => {
    const skeleton = backbone();
    skeleton.bones.push(link("leftHand", "hips", transform(-1)));
    const rig =
      prepareSkeletonPoseResolution(skeleton);
    const ends = rig.prepareBones(["leftHand", "head"]);
    const head = rig.prepareBones(["head"]);
    assert.deepEqual(
      rig.resolve(pose(skeleton)).map(({ bone }) => bone),
      ["hips", "spine", "head", "leftHand"],
    );
    for (const [twist, z] of [
      [90, -2],
      [-90, 2],
      [90, -2],
    ] as const) {
      const at = pose(skeleton, [joint("spine", { twist })], transform(3));
      const frames = ends.map(at);
      assert.equal(Object.keys(frames).length, 2);
      position(frames[BONE_INDEX.head]?.worldPosition, 3, 2, z);
      position(
        frames[BONE_INDEX.leftHand]?.worldPosition,
        2,
        1,
        0,
      );
      position(head.resolve(at)[0]?.worldPosition, 3, 2, z);
      position(
        rig.resolveMap(at)[BONE_INDEX.head]?.worldPosition,
        3,
        2,
        z,
      );
    }
  });

  test("accepts a captured reading and refuses copied or foreign ownership", () => {
    const skeleton = backbone();
    const rig =
      prepareSkeletonPoseResolution(skeleton);
    const source = pose(skeleton, [], transform(2));
    const reading = rig.read(source);
    const demand = rig.prepareBones(["head"]);
    assert.equal(reading.index("head"), 2);
    assert.equal(reading.index("leftHand"), -1);
    assert.throws(() => reading.bone(-1), /no bone row/);
    source.root!.translation.x = 100;
    position(
      demand.read(reading)[BONE_INDEX.head]?.worldPosition,
      4,
      2,
      0,
    );
    const otherRig =
      prepareSkeletonPoseResolution(skeleton);
    assert.throws(() => demand.read(otherRig.read(source)), /own rig reading/);
    assert.throws(() => demand.read({ ...reading }), /own rig reading/);
    assert.equal(
      prepareAdmitPreparedSkeletonPoseSource(rig)(
        source,
      ),
      true,
    );
    assert.equal(
      prepareAdmitPreparedSkeletonPoseSource({
        ...rig,
      })(source),
      false,
    );
    assert.throws(
      () => preparedSkeletonRest({ ...rig }),
      /engine-prepared skeleton rig/,
    );
  });

  test("skips unreachable bones and resolves an empty rootless rig", () => {
    const unreachable = link("leftHand", "leftUpperArm", transform(4));
    const skeleton = backbone();
    skeleton.bones.push(unreachable);
    const rig =
      prepareSkeletonPoseResolution(skeleton);
    assert.deepEqual(
      rig.prepareBones(["leftHand"]).resolve(pose(skeleton)),
      [],
    );
    const rootless: IAutoMovieSkeleton = {
      id: "rootless",
      bones: [unreachable],
    };
    assert.deepEqual(
      prepareSkeletonPoseResolution(
        rootless,
      ).resolve(pose(rootless)),
      [],
    );
  });
});

describe("prepareResolvePoseMap", () => {
  test("projects unique requested bones and publishes fresh frames after duplicate joints", () => {
    const skeleton = backbone();
    skeleton.bones.push(link("jaw", "jaw"));
    const read = prepareResolvePoseMap(skeleton, ["head", "jaw", "head"]);
    const posed = read(
      pose(
        skeleton,
        [joint("spine", { twist: -90 }), joint("spine", { twist: 90 })],
        transform(3),
      ),
    );
    const neutral = read(pose(skeleton));
    const { head } = BONE_INDEX;
    assert.deepEqual(Object.keys(posed), [String(head)]);
    position(posed[head]?.worldPosition, 3, 2, -2);
    position(neutral[head]?.worldPosition, 2, 2, 0);
    assert.notEqual(posed, neutral);
    assert.notEqual(posed[head], neutral[head]);
    assert.notEqual(posed[head]?.worldPosition, neutral[head]?.worldPosition);
    assert.notEqual(posed[head]?.worldRotation, neutral[head]?.worldRotation);
    assert.notEqual(posed[head]?.localRotation, neutral[head]?.localRotation);
    assert.notEqual(
      neutral[head]?.localRotation,
      skeleton.bones[0]!.rest.rotation,
    );
  });

  test("admits pruned and unreachable joints in authored order", () => {
    const skeleton = backbone();
    skeleton.bones.push(
      {
        ...link("leftFoot", "hips"),
        axes: {
          ...DEFAULT_JOINT_AXES,
          twist: { x: 0, y: 0, z: 0 },
        },
      },
      {
        ...link("leftHand", "leftLowerArm"),
        axes: {
          ...DEFAULT_JOINT_AXES,
          flexion: { x: 0, y: 0, z: 0 },
        },
      },
    );
    const read = prepareResolvePoseMap(skeleton, ["head"]);
    const foot = joint("leftFoot", { twist: 0 });
    const hand = joint("leftHand", { flexion: 0 });
    assert.throws(() => read(pose(skeleton, [foot, hand])), /axes\.twist/);
    assert.throws(() => read(pose(skeleton, [hand, foot])), /axes\.flexion/);
  });
});

describe("prepared pose overlays", () => {
  test("recomposes edited descendants and restores the captured pose across reads", () => {
    const skeleton = backbone();
    skeleton.bones.unshift(
      link("jaw", "head", transform(1)),
      link("leftHand", "hips", transform(-2)),
    );
    const rig =
      prepareSkeletonPoseResolution(skeleton);
    const source = pose(
      skeleton,
      [joint("spine", { twist: 90 })],
      transform(4),
    );
    const overlay = rig.preparePose(source, ["leftHand", "jaw"]);
    source.root!.translation.x = 100;
    source.joints[0]!.twist = 45;
    const spine = joint("spine", { twist: -90 });
    const head = joint("head", { twist: 90 });
    const { jaw, leftHand, spine: spineSlot } = BONE_INDEX;
    const changed = overlay.resolveMap([
      joint("spine", { twist: 90 }),
      head,
      spine,
    ]);
    assert.equal(changed[spineSlot], undefined);
    position(changed[jaw]?.worldPosition, 5, 2, 2);
    position(changed[leftHand]?.worldPosition, 2, 1, 0);
    changed[jaw]!.worldPosition.x = 100;
    position(overlay.resolveMap([spine])[jaw]?.worldPosition, 4, 2, 3);
    position(overlay.resolveMap([])[jaw]?.worldPosition, 4, 2, -3);
  });

  test("stages reentrant and interrupted edits before committing to the result", () => {
    const skeleton = backbone();
    const rig =
      prepareSkeletonPoseResolution(skeleton);
    const overlay = rig.preparePose(pose(skeleton), ["head"]);
    const spin = joint("spine", { twist: 90 });
    const benign: IAutoMovieJointPose = {
      ...joint("leftFoot", {}),
      get flexion(): number {
        position(overlay.resolve([])[0]?.worldPosition, 2, 2, 0);
        return 0;
      },
    };
    position(overlay.resolve([spin, benign])[0]?.worldPosition, 0, 2, -2);
    const interrupted: IAutoMovieJointPose = {
      ...joint("leftFoot", {}),
      get flexion(): never {
        throw new Error("interrupted joint read");
      },
    };
    assert.throws(
      () => overlay.resolve([spin, interrupted]),
      /interrupted joint read/,
    );
    position(overlay.resolve([])[0]?.worldPosition, 2, 2, 0);
  });
});

describe("humanoid clinical frames", () => {
  test("raises and lowers both T-pose arms using the same clinical angle", () => {
    const skeleton: IAutoMovieSkeleton = {
      id: "arms",
      bones: [
        link("hips", null, transform(0, 2)),
        link("leftUpperArm", "hips", transform(1)),
        link("rightUpperArm", "hips", transform(-1)),
        link("leftHand", "leftUpperArm", transform(2)),
        link("rightHand", "rightUpperArm", transform(-2)),
      ],
    };
    const rig = prepareSkeletonPoseResolution(
      skeleton,
      HUMANOID_JOINT_AXES,
      HUMANOID_REST_FRAMES,
    );
    const demand = rig.prepareBones(["leftHand", "rightHand"]);
    for (const [angle, height, spread] of [
      [0, 0, 1],
      [90, 2, 3],
      [180, 4, 1],
    ] as const) {
      const frames = demand.map(
        pose(skeleton, [
          joint("leftUpperArm", { abduction: angle }),
          joint("rightUpperArm", { abduction: angle }),
        ]),
      );
      position(
        frames[BONE_INDEX.leftHand]?.worldPosition,
        spread,
        height,
        0,
      );
      position(
        frames[BONE_INDEX.rightHand]?.worldPosition,
        -spread,
        height,
        0,
      );
    }
  });

  const motions = [
    ["Shoulder", "flexion", "x", 1, "z", 1, "protraction"],
    ["Shoulder", "abduction", "x", 1, "y", 1, "elevation"],
    ["UpperArm", "flexion", "x", 1, "z", 1, "forward raise"],
    ["UpperArm", "twist", "z", 1, "y", 1, "shoulder external rotation"],
    ["LowerArm", "flexion", "x", 1, "z", 1, "elbow flexion"],
    ["LowerArm", "twist", "y", -1, "z", -1, "pronation"],
    ["Hand", "flexion", "x", 1, "y", -1, "palmar flexion"],
    ["Hand", "abduction", "x", 1, "z", 1, "radial deviation"],
    ["IndexProximal", "flexion", "x", 1, "y", -1, "finger flexion"],
    ["IndexProximal", "abduction", "x", 1, "z", 1, "index spread"],
    ["RingProximal", "abduction", "x", 1, "z", -1, "ring spread"],
    ["ThumbProximal", "flexion", "x", 1, "y", -1, "thumb flexion"],
    ["UpperLeg", "flexion", "y", -1, "z", 1, "hip flexion"],
    ["UpperLeg", "abduction", "y", -1, "x", 1, "hip abduction"],
    ["UpperLeg", "twist", "z", 1, "x", 1, "hip external rotation"],
    ["LowerLeg", "flexion", "y", -1, "z", -1, "knee flexion"],
    ["Foot", "flexion", "z", 1, "y", 1, "ankle dorsiflexion"],
    ["Foot", "abduction", "y", -1, "x", 1, "eversion"],
    ["Foot", "twist", "z", 1, "x", 1, "toe-out"],
    ["Toes", "flexion", "z", 1, "y", 1, "toe dorsiflexion"],
  ] as const;
  for (const [suffix, axis, start, from, toward, to, name] of motions)
    test(`mirrors ${name} for the same clinical angle`, () => {
      const left = `left${suffix}` as const;
      const right = `right${suffix}` as const;
      const skeleton: IAutoMovieSkeleton = {
        id: "paired",
        bones: [link("hips", null), link(left, "hips"), link(right, "hips")],
      };
      const rig = prepareSkeletonPoseResolution(
        skeleton,
        HUMANOID_JOINT_AXES,
        HUMANOID_REST_FRAMES,
      );
      const frames = rig.resolveMap(
        pose(skeleton, [
          joint(left, { [axis]: 30 }),
          joint(right, { [axis]: 30 }),
        ]),
      );
      for (const [bone, side] of [
        [left, 1],
        [right, -1],
      ] as const) {
        const probe: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
        const expected: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
        probe[start] = from * (start === "x" ? side : 1);
        expected[start] = (probe[start] * Math.sqrt(3)) / 2;
        expected[toward] = (to * (toward === "x" ? side : 1)) / 2;
        position(
          rotateVector(
            frames[BONE_INDEX[bone]]!.localRotation,
            probe,
          ),
          expected.x,
          expected.y,
          expected.z,
        );
      }
    });
});
