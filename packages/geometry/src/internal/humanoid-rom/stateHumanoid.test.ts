import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryTransform as Transform } from "../../math/algebra/AutoMovieGeometryTransform";
import { DEFAULT_JOINT_AXES } from "../kinematics/joint-axes/DEFAULT_JOINT_AXES";
import { HUMANOID_JOINT_AXES } from "../kinematics/joint-axes/HUMANOID_JOINT_AXES";
import { DEFAULT_HUMANOID_ROM } from "./DEFAULT_HUMANOID_ROM";
import { stateHumanoid } from "./stateHumanoid";

function chain(...names: AutoMovieHumanoidBone[]): IAutoMovieSkeleton {
  return {
    id: "person",
    bones: names.map(
      (bone, i): IAutoMovieBone => ({
        bone,
        parent: names[i - 1] ?? null,
        rest: Transform.identity(),
        constraint: null,
      }),
    ),
  };
}

describe("stateHumanoid", (): void => {
  test("states ranges, axes, shared limits and follows on a bare skeleton, and leaves the input", (): void => {
    const bare: IAutoMovieSkeleton = chain("hips", "spine", "chest", "leftShoulder", "leftUpperArm", "leftLowerArm");
    const { bones, sumLimits, follows } = stateHumanoid(bare);
    assert.deepEqual(
      bones.map(({ constraint }): IAutoMovieJointConstraint | null => constraint),
      [
        null,
        DEFAULT_HUMANOID_ROM.spine,
        DEFAULT_HUMANOID_ROM.chest,
        DEFAULT_HUMANOID_ROM.leftShoulder,
        DEFAULT_HUMANOID_ROM.leftUpperArm,
        DEFAULT_HUMANOID_ROM.leftLowerArm,
      ],
    );
    assert.equal(bones[1]!.axes, DEFAULT_JOINT_AXES);
    assert.equal(bones[4]!.axes, HUMANOID_JOINT_AXES.leftUpperArm);
    // The upper chest is absent, so the limit of the trunk names the other two.
    assert.deepEqual(sumLimits!.map(({ of }) => of.map(({ bone }) => bone)), [["spine", "chest"]]);
    assert.deepEqual(follows!.map(({ bone }) => bone), ["leftShoulder"]);
    assert.ok(bare.bones.every((bone) => bone.constraint === null && bone.axes === undefined));
    assert.equal(bare.sumLimits, undefined);
  });

  test("keeps what the skeleton states itself", (): void => {
    const constraint: IAutoMovieJointConstraint = { flexion: { min: 0, max: 10 }, abduction: null, twist: null };
    const axes: IAutoMovieJointAxes = { ...DEFAULT_JOINT_AXES, flexion: { x: -1, y: 0, z: 0 } };
    const bare: IAutoMovieSkeleton = chain("spine", "chest");
    const stated: IAutoMovieSkeleton = stateHumanoid({
      ...bare,
      bones: [{ ...bare.bones[0]!, constraint, axes }, bare.bones[1]!],
      sumLimits: [],
      follows: [],
      turns: [],
    });
    assert.equal(stated.bones[0]!.constraint, constraint);
    assert.equal(stated.bones[0]!.axes, axes);
    assert.deepEqual([stated.sumLimits, stated.follows, stated.turns], [[], [], []]);
  });

  test("states no shared limit and no follow for bones that carry none", (): void => {
    const { sumLimits, follows, turns } = stateHumanoid(chain("leftUpperLeg", "leftLowerLeg"));
    assert.deepEqual([sumLimits, follows], [[], []]);
    // The turn of a shin needs its own joint alone.
    assert.deepEqual(turns!.map(({ bone }) => bone), ["leftLowerLeg"]);
  });
});
