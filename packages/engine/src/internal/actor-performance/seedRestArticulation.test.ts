import type {
  IAutoMovieJointPose,
  IAutoMovieMotion,
  IAutoMoviePose,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { seedRestArticulation } from "./seedRestArticulation";

function joint(bone: IAutoMovieJointPose["bone"], flexion: number): IAutoMovieJointPose {
  return { bone, flexion, abduction: null, twist: null };
}

describe("seedRestArticulation", (): void => {
  const rest: IAutoMoviePose = {
    skeleton: "rig",
    root: null,
    joints: [joint("spine", 1), joint("leftHand", 2), joint("head", 3)],
  };
  const motion: IAutoMovieMotion = {
    id: "wave",
    skeleton: "rig",
    duration: 1,
    loop: "none",
    keyframes: [0, 1].map((time: number) => ({
      time,
      pose: { skeleton: "rig", root: null, joints: [joint("leftHand", 40 * time)] },
      expression: null,
      easing: "linear" as const,
      bezier: null,
    })),
  };

  test("keeps driven joints first and appends every undriven rest joint", (): void => {
    const seeded: IAutoMovieMotion = seedRestArticulation(motion, rest);
    assert.deepEqual(
      seeded.keyframes.map((k) => k.pose.joints.map((j: IAutoMovieJointPose): [string, number | null] => [j.bone, j.flexion])),
      [
        [["leftHand", 0], ["spine", 1], ["head", 3]],
        [["leftHand", 40], ["spine", 1], ["head", 3]],
      ],
    );
  });

  test("copies each rest joint per key and leaves the inputs unchanged", (): void => {
    const seeded: IAutoMovieMotion = seedRestArticulation(motion, rest);
    assert.notEqual(seeded.keyframes[0]!.pose.joints[1], rest.joints[0]);
    assert.notEqual(seeded.keyframes[0]!.pose.joints[1], seeded.keyframes[1]!.pose.joints[1]);
    assert.equal(motion.keyframes[0]!.pose.joints.length, 1);
    assert.equal(rest.joints.length, 3);
  });
});
