import { nclose, qclose, vclose } from "@automovie/config";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieConstraintError,
  IAutoMovieHumanoidRetargetProps,
  IAutoMovieHumanoidRetargetResult,
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCoreHumanoidJointAxes } from "../../kinematics/joint/AutoMovieCoreHumanoidJointAxes";
import { AutoMovieCoreHumanoidRestFrame } from "../../rom/AutoMovieCoreHumanoidRestFrame";
import { prepareResolvePose } from "../pose-resolution/prepareResolvePose";
import { retargetingRetargetHumanoidMotion } from "./retargetingRetargetHumanoidMotion";

/** Bones with parents and T-pose offsets in metres, parent first. */
const BODY: readonly (readonly [
  AutoMovieHumanoidBone,
  AutoMovieHumanoidBone | null,
  readonly [number, number, number],
])[] = [
  ["hips", null, [0, 1, 0]],
  ["spine", "hips", [0, 0.1, 0]],
  ["chest", "spine", [0, 0.1, 0]],
  ["upperChest", "chest", [0, 0.1, 0]],
  ["neck", "upperChest", [0, 0.15, 0]],
  ["head", "neck", [0, 0.1, 0]],
  ["leftShoulder", "upperChest", [0.05, 0.1, 0]],
  ["leftUpperArm", "leftShoulder", [0.1, 0, 0]],
  ["leftLowerArm", "leftUpperArm", [0.25, 0, 0]],
  ["rightShoulder", "upperChest", [-0.05, 0.1, 0]],
  ["rightUpperArm", "rightShoulder", [-0.1, 0, 0]],
  ["leftUpperLeg", "hips", [0.1, 0, 0]],
  ["leftLowerLeg", "leftUpperLeg", [0, -0.5, 0]],
  ["leftFoot", "leftLowerLeg", [0, -0.5, 0]],
];

/** The body without some bones, whose offsets pass to the bones below them. */
function rig(id: string, without: readonly AutoMovieHumanoidBone[] = []): IAutoMovieSkeleton {
  const bones: IAutoMovieBone[] = [];
  for (const [bone, above, offset] of BODY) {
    if (without.includes(bone)) continue;
    let parent: AutoMovieHumanoidBone | null = above;
    let [x, y, z]: readonly [number, number, number] = offset;
    while (parent !== null && without.includes(parent)) {
      const entry: (typeof BODY)[number] = BODY.find(([name]): boolean => name === parent)!;
      x += entry[2][0];
      y += entry[2][1];
      z += entry[2][2];
      parent = entry[1];
    }
    bones.push({
      bone,
      parent,
      constraint: null,
      rest: {
        translation: { x, y, z },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
    });
  }
  return { id, bones };
}

function joint(bone: AutoMovieHumanoidBone, flexion: number, abduction: number, twist: number): IAutoMovieJointPose {
  return { bone, flexion, abduction, twist };
}

function clip(joints: IAutoMovieJointPose[], root: readonly [number, number, number] = [0, 0, 0]): IAutoMovieMotion {
  return {
    id: "take",
    skeleton: "source",
    duration: 1,
    loop: "none",
    gaitCycle: null,
    keyframes: [0, 1].map((time: number): IAutoMovieKeyframe => ({
      time,
      pose: {
        skeleton: "source",
        root: {
          translation: { x: root[0], y: root[1], z: root[2] },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        joints: time === 0 ? [] : joints,
      },
      expression: null,
      easing: "linear",
      bezier: null,
    })),
  };
}

function retarget(
  source: IAutoMovieSkeleton,
  target: IAutoMovieSkeleton,
  motion: IAutoMovieMotion,
  props: Partial<IAutoMovieHumanoidRetargetProps> = {},
): IAutoMovieHumanoidRetargetResult {
  return retargetingRetargetHumanoidMotion({
    source, target, motion, contacts: { enabled: false }, ...props,
  });
}

/** Moves the hips and the sole, leaving the rest of the body as it is. */
function legs(id: string, hips: number, foot: number): IAutoMovieSkeleton {
  const skeleton: IAutoMovieSkeleton = rig(id);
  for (const { bone, rest } of skeleton.bones) {
    if (bone === "hips") rest.translation.y = hips;
    if (bone === "leftLowerLeg" || bone === "leftFoot") rest.translation.y = (foot - hips) / 2;
  }
  return skeleton;
}

describe("retargetingRetargetHumanoidMotion", (): void => {
  const joints: IAutoMovieJointPose[] = [
    joint("spine", 8, 3, -4),
    joint("chest", 6, -4, 5),
    joint("upperChest", 5, 2, 6),
    joint("neck", 7, 4, 10),
    joint("head", -6, 3, 12),
    joint("leftShoulder", 4, 5, 0),
    joint("leftUpperArm", 20, 35, 10),
    joint("leftLowerArm", 40, 0, 0),
  ];

  for (const absent of [
    ["neck"],
    ["leftShoulder", "rightShoulder"],
    ["chest", "upperChest", "neck", "leftShoulder", "rightShoulder"],
  ] as const)
    test(`keeps every remaining orientation without ${absent.join(", ")}`, (): void => {
      const source: IAutoMovieSkeleton = rig("source");
      const target: IAutoMovieSkeleton = rig("target", absent);
      const motion: IAutoMovieMotion = clip(joints);
      const before: IAutoMovieMotion = structuredClone(motion);
      const result: IAutoMovieHumanoidRetargetResult = retarget(source, target, motion);
      assert.ok(result.success, JSON.stringify(result));
      assert.deepEqual(motion, before);
      const [read, want]: ReturnType<typeof prepareResolvePose>[] = [target, source].map(
        (skeleton: IAutoMovieSkeleton): ReturnType<typeof prepareResolvePose> =>
          prepareResolvePose(skeleton, AutoMovieCoreHumanoidJointAxes, AutoMovieCoreHumanoidRestFrame),
      );
      for (const [index, { pose }] of result.value.motion.keyframes.entries()) {
        assert.ok(pose.joints.every(({ bone }: IAutoMovieJointPose): boolean => !absent.some((name): boolean => name === bone)));
        const wanted: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = new Map(
          want!(motion.keyframes[index]!.pose).map((bone: IAutoMovieResolvedBone): [AutoMovieHumanoidBone, IAutoMovieResolvedBone] => [bone.bone, bone]),
        );
        for (const { bone, worldRotation } of read!(pose))
          assert.ok(qclose(worldRotation, wanted.get(bone)!.worldRotation, 1e-9), `${bone} at ${index}`);
      }
    });

  test("reports an upper chest bend that the shoulders below it cannot take", (): void => {
    // A bend about the side axis runs along the collarbones, so it twists them.
    const result: IAutoMovieHumanoidRetargetResult = retarget(rig("source"), rig("target", ["upperChest"]), clip([joint("upperChest", 6, 0, 0)]));
    assert.ok(!result.success);
    assert.deepEqual(
      result.errors.map(({ kind, reason }: IAutoMovieConstraintError): string => `${kind} ${reason.split(";")[0]}`).sort(),
      ["rom leftShoulder does not move in twist", "rom rightShoulder does not move in twist"],
    );
  });

  test("refuses an absent bone the caller names, and any absent bone outside the trunk", (): void => {
    const source: IAutoMovieSkeleton = rig("source");
    for (const [target, props, bone] of [
      [rig("target", ["neck"]), { requiredBones: ["neck"] }, "neck"],
      [rig("target", ["leftLowerArm"]), {}, "leftLowerArm"],
    ] as const) {
      const result: IAutoMovieHumanoidRetargetResult = retarget(source, target, clip(joints), {
        requiredBones: "requiredBones" in props ? [...props.requiredBones] : undefined,
      });
      assert.ok(!result.success);
      assert.ok(result.errors.some(({ path }: IAutoMovieConstraintError): boolean => path === `$input.target.bones["${bone}"]`));
    }
  });

  test("scales the root by leg height, not by standing height", (): void => {
    // Both bodies stand 1.55 m tall to the head. Only the hips differ.
    const source: IAutoMovieSkeleton = legs("source", 1, 0);
    const target: IAutoMovieSkeleton = legs("target", 0.8, 0);
    target.bones[1]!.rest.translation.y += 0.2;
    const result: IAutoMovieHumanoidRetargetResult = retarget(source, target, clip([], [0.5, -0.1, 2]));
    assert.ok(result.success);
    assert.ok(nclose(result.value.characterization.rootScale, 0.8, 1e-12));
    // The source hips dip by a tenth of its leg, so the target's do too.
    assert.ok(vclose(result.value.motion.keyframes[0]!.pose.root!.translation, { x: 0.4, y: -0.08, z: 1.6 }, 1e-12));
  });

  test("measures hips from the lowest bone of a rig that reaches below its origin", (): void => {
    const result: IAutoMovieHumanoidRetargetResult = retarget(legs("source", 0, -0.5), legs("target", 1, 0), clip([], [0, 0, 1]));
    assert.ok(result.success);
    assert.ok(nclose(result.value.characterization.rootScale, 2, 1e-12));
  });

  test("needs an explicit scale when the hips rest on the ground", (): void => {
    const source: IAutoMovieSkeleton = rig("source");
    source.bones = source.bones.filter(({ bone }: IAutoMovieBone): boolean => !/Leg$|Foot$/u.test(bone));
    source.bones[0]!.rest.translation.y = 0;
    const refused: IAutoMovieHumanoidRetargetResult = retarget(source, rig("target"), clip([]));
    assert.ok(!refused.success);
    assert.ok(refused.errors.some(({ path }: IAutoMovieConstraintError): boolean => path === "$input.rootScale"));
    const given: IAutoMovieHumanoidRetargetResult = retarget(source, rig("target"), clip([]), { rootScale: 1.25 });
    assert.ok(given.success);
    assert.equal(given.value.characterization.rootScale, 1.25);
  });
});
