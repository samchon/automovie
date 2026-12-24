import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieJointSumLimit,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { DEFAULT_HUMANOID_SUM_LIMITS } from "../humanoid-rom/DEFAULT_HUMANOID_SUM_LIMITS";
import type { IJointSumFault } from "./IJointSumFault";
import { prepareJointSumLimits } from "./prepareJointSumLimits";

const rest = {
  translation: { x: 0, y: 1, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

function skeleton(
  bones: AutoMovieHumanoidBone[],
  sumLimits?: IAutoMovieJointSumLimit[],
): Pick<IAutoMovieSkeleton, "bones" | "sumLimits"> {
  return {
    bones: bones.map((bone, i) => ({
      bone,
      parent: bones[i - 1] ?? null,
      rest,
      constraint: null,
    })),
    ...(sumLimits === undefined ? {} : { sumLimits }),
  };
}

function twist(bone: AutoMovieHumanoidBone, angle: number): IAutoMovieJointPose {
  return { bone, flexion: null, abduction: null, twist: angle };
}

function faults(
  rig: Parameters<typeof prepareJointSumLimits>[0],
  joints: IAutoMovieJointPose[],
  restFrames?: Parameters<typeof prepareJointSumLimits>[1],
): IJointSumFault[] {
  const output: IJointSumFault[] = [];
  prepareJointSumLimits(rig, restFrames).scan(joints, (fault) => void output.push(fault));
  return output;
}

const TRUNK: AutoMovieHumanoidBone[] = ["hips", "spine", "chest", "upperChest"];
const LIMITS: IAutoMovieJointSumLimit[] = [...DEFAULT_HUMANOID_SUM_LIMITS];

describe("prepareJointSumLimits", (): void => {
  test("holds the stated turn of a whole trunk, to either side", (): void => {
    const turned = (sign: number) => [
      twist("spine", sign * 10),
      twist("chest", sign * 35),
      twist("upperChest", sign * 10),
    ];
    assert.deepEqual(faults(skeleton(TRUNK, LIMITS), turned(1)), [
      { limit: 0, actual: 55, bound: 45, excess: 10 },
    ]);
    assert.deepEqual(faults(skeleton(TRUNK, LIMITS), turned(-1)), [
      { limit: 0, actual: -55, bound: -45, excess: 10 },
    ]);
    assert.deepEqual(faults(skeleton(TRUNK, LIMITS), turned(1).slice(0, 2)), []);
  });

  test("a skeleton that states none has none, and an absent joint counts as zero", (): void => {
    const joints = [twist("spine", 40), twist("chest", 20)];
    assert.deepEqual(faults(skeleton(TRUNK), joints), []);
    assert.deepEqual(faults(skeleton(TRUNK, []), joints), []);
    assert.deepEqual(faults(skeleton(["spine"], LIMITS), joints), []);
  });

  test("reads bounds at another sum, linear between entries and held beyond", (): void => {
    const rig = skeleton(["neck", "head"], [
      {
        of: [{ bone: "head", axis: "twist", weight: 1 }],
        by: [{ bone: "neck", axis: "flexion", weight: 2 }],
        bounds: [
          { at: 0, min: -80, max: 80 },
          { at: 40, min: -40, max: 20 },
        ],
      },
    ]);
    const boundAt = (flexion: number, angle: number): number | undefined =>
      faults(rig, [
        { bone: "neck", flexion, abduction: null, twist: null },
        twist("head", angle),
      ])[0]?.bound;
    assert.equal(boundAt(-5, 90), 80);
    assert.equal(boundAt(10, 90), 50);
    assert.equal(boundAt(10, -90), -60);
    assert.equal(boundAt(30, 90), 20);
    assert.equal(boundAt(10, 50), undefined);
  });

  test("a resting angle counts with the rest angle handed over, and else as zero", (): void => {
    const rig = skeleton(["leftUpperArm"], [
      {
        of: [{ bone: "leftUpperArm", axis: "abduction", weight: 1 }],
        bounds: [{ at: 0, min: 0, max: 80 }],
      },
    ]);
    assert.deepEqual(faults(rig, [], { leftUpperArm: { abduction: { sign: 1, neutral: 90 } } }), [
      { limit: 0, actual: 90, bound: 80, excess: 10 },
    ]);
    assert.deepEqual(faults(rig, []), []);
  });

  test("clamps by one share of the terms that push, and keeps a pose in bounds", (): void => {
    const { clamp } = prepareJointSumLimits(skeleton(TRUNK, LIMITS));
    const joints = [
      twist("spine", -5),
      { bone: "chest" as const, flexion: 7, abduction: null, twist: 40 },
      twist("upperChest", 20),
    ];
    const clamped = clamp(joints);
    assert.equal(clamped[0], joints[0]);
    assert.equal(clamped[1]!.flexion, 7);
    assert.ok(Math.abs(clamped[1]!.twist! - (40 * 50) / 60) < 1e-9);
    assert.ok(Math.abs(clamped[2]!.twist! - (20 * 50) / 60) < 1e-9);
    const inside = [twist("spine", 10), twist("chest", 20)];
    assert.equal(clamp(inside), inside);
  });
});
