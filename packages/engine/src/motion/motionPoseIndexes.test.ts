import type {
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieMotionSample,
  IAutoMovieTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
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
      const reads = [0, 0, 0];
      const motion = fixture(reads);
      const read = prepare(mode, motion);
      const prepared = reads.slice();
      const cases = [
        [0.5, [joint("head", 20), joint("leftHand", null, 8), joint("rightHand", 20)], 2, 1.5, 0.5],
        [
          1,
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
      ] as const;
      for (const i of [2, 0, 1, 0, 2]) {
        const [time, joints, x, scale, expression] = cases[i]!;
        const result = read(time);
        assert.equal(result.pose.skeleton, "rig");
        assert.deepEqual(result.pose.joints, joints);
        assert.deepEqual(result.pose.root, root(x, scale));
        if (mode === "motion")
          assert.deepEqual(result.expression, { preset: "happy", intensity: expression, blendshapes: null });
      }
      assert.deepEqual(reads, prepared, "interior seeks only use the prepared indexes");
      const first = read(0);
      const last = read(2);
      assert.equal(first.pose.joints, authored[0]);
      assert.equal(last.pose.joints, authored[2]);
      assert.equal(first.pose.root, null);
      assert.equal(last.pose.root, motion.keyframes[2]!.pose.root);
      assert.deepEqual(reads, [prepared[0]! + 1, prepared[1], prepared[2]! + 1]);
      assert.deepEqual(prepared, [1, 1, 1], "each participating key contributes one joint array");
    });

  test("does not index a singleton key and borrows its pose when sampled", () => {
    const reads = [0, 0, 0];
    const motion = fixture(reads);
    const read = prepare("pose", { ...motion, keyframes: motion.keyframes.slice(0, 1) });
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
  const read = Sampling.prepareSamplePose(motion);
  return (t) => ({ pose: read(t), expression: null });
}

function fixture(reads: number[]): IAutoMovieMotion {
  return {
    id: "sparse",
    skeleton: "rig",
    loop: "none",
    duration: 2,
    keyframes: authored.map((joints, time): IAutoMovieKeyframe => ({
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
