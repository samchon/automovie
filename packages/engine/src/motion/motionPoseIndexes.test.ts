import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieMotionSample,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieEngineMotionSampling as Sampling } from "../index";

const authored: readonly IAutoMovieJointPose[][] = [
  [joint("head", 10), joint("leftHand", null, 20), joint("head", 30)],
  [
    joint("rightHand", 40),
    joint("head", 50),
    joint("leftHand", null, -4),
    joint("head", 10),
  ],
  [joint("spine", 10), joint("leftHand", null, 12), joint("rightHand", 80)],
];

describe("native motion pose sampling", () => {
  for (const mode of ["pose", "motion"] as const)
    test(`indexes each participating key once while preserving ${mode} output and endpoint ownership`, () => {
      const reads: number[] = [0, 0, 0];
      const motion: IAutoMovieMotion = fixture(reads);
      const read: ReturnType<typeof prepare> = prepare(mode, motion);
      const prepared: number[] = reads.slice();
      // A step inside the outgoing interval blends at zero. At the key
      // itself the authored sparse pose owns the sample, including duplicates.
      const step: IAutoMovieMotion = fixture([0, 0, 0]);
      step.keyframes[1]!.easing = "step";
      const held: ReturnType<typeof prepare> = prepare(mode, step);
      const cases: readonly (readonly [number, readonly IAutoMovieJointPose[], number, number, number])[] = [
        [0.5, [joint("head", 20), joint("leftHand", null, 8), joint("rightHand", 20)], 2, 1.5, 0.5],
        [
          1.25,
          [joint("rightHand", 40), joint("head", 10), joint("leftHand", null, -4), joint("spine", 0)],
          4,
          2,
          1,
        ],
        [
          1.5,
          [joint("rightHand", 60), joint("head", 5), joint("leftHand", null, 4), joint("spine", 5)],
          6,
          3,
          0.5,
        ],
      ];
      for (const i of [2, 0, 1, 0, 2]) {
        const [time, joints, x, scale, expression] = cases[i]!;
        const result: IAutoMovieMotionSample = i === 1 ? held(time) : read(time);
        assert.equal(result.pose.skeleton, "rig");
        // The half and zero blends here have exact binary representations.
        assert.equal(result.pose.joints.length, joints.length);
        for (const [index, expected] of joints.entries()) {
          const actual: IAutoMovieJointPose = result.pose.joints[index]!;
          assert.equal(actual.bone, expected.bone);
          for (const axis of ["flexion", "abduction", "twist"] as const) {
            const angle: number | null = expected[axis];
            if (angle === null) assert.equal(actual[axis], null);
            else assert.ok(actual[axis] !== null && nclose(actual[axis], angle, 0));
          }
        }
        const target: IAutoMovieTransform = root(x, scale);
        assert.ok(vclose(result.pose.root!.translation, target.translation, 0));
        assert.ok(vclose(result.pose.root!.scale, target.scale, 0));
        for (const axis of ["x", "y", "z", "w"] as const)
          assert.ok(nclose(result.pose.root!.rotation[axis], target.rotation[axis], 0));
        if (mode === "motion") {
          assert.equal(result.expression!.preset, "happy");
          assert.ok(nclose(result.expression!.intensity, expression, 0));
          assert.equal(result.expression!.blendshapes, null);
        }
        const middle: IAutoMovieMotionSample = read(1);
        assert.equal(middle.pose.skeleton, "rig");
        assert.equal(middle.pose.joints, authored[1]);
        assert.equal(middle.pose.root, motion.keyframes[1]!.pose.root);
        if (mode === "motion") assert.equal(middle.expression, motion.keyframes[1]!.expression);
      }
      assert.deepEqual(reads, prepared, "interior seeks only use the prepared indexes");
      const first: IAutoMovieMotionSample = read(0);
      const last: IAutoMovieMotionSample = read(2);
      assert.equal(first.pose.joints, authored[0]);
      assert.equal(last.pose.joints, authored[2]);
      assert.equal(first.pose.root, null);
      assert.equal(last.pose.root, motion.keyframes[2]!.pose.root);
      assert.deepEqual(reads, prepared, "endpoints reuse the same joint arrays");
      assert.deepEqual(prepared, [1, 1, 1], "each participating key contributes one joint array");
    });

  test("does not index a singleton key and borrows its pose when sampled", () => {
    const reads: number[] = [0, 0, 0];
    const motion: IAutoMovieMotion = fixture(reads);
    const read: ReturnType<typeof prepare> = prepare("pose", { ...motion, keyframes: motion.keyframes.slice(0, 1) });
    assert.deepEqual(reads, [0, 0, 0]);
    assert.equal(read(1).pose.joints, authored[0]);
    assert.deepEqual(reads, [1, 0, 0]);
  });
});

function prepare(
  mode: "pose" | "motion",
  motion: IAutoMovieMotion,
): (t: number) => IAutoMovieMotionSample {
  if (mode === "motion") return Sampling.prepareSampleMotion(motion);
  const read: ReturnType<typeof Sampling.prepareSamplePose> = Sampling.prepareSamplePose(motion);
  return (t: number): IAutoMovieMotionSample => ({ pose: read(t), expression: null });
}

function fixture(reads: number[]): IAutoMovieMotion {
  return {
    id: "sparse",
    skeleton: "rig",
    loop: "none",
    duration: 2,
    keyframes: authored.map((joints: IAutoMovieJointPose[], time: number): IAutoMovieKeyframe => ({
      time,
      bezier: null,
      easing: "linear",
      expression: time === 1 ? { preset: "happy", intensity: 1, blendshapes: null } : null,
      pose: {
        skeleton: "rig",
        root: time === 0 ? null : root(4 * time, 2 * time),
        get joints(): IAutoMovieJointPose[] {
          reads[time]! += 1;
          return joints;
        },
      },
    })),
  };
}

function joint(
  bone: IAutoMovieJointPose["bone"],
  flexion: number | null,
  abduction: number | null = null,
): IAutoMovieJointPose {
  return { bone, flexion, abduction, twist: null };
}

function root(x: number, scale: number): IAutoMovieTransform {
  return {
    translation: { x, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: scale, y: scale, z: scale },
  };
}
