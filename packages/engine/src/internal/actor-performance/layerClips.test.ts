import type {
  AutoMovieHumanoidBone,
  IAutoMovieExpression,
  IAutoMovieGaitCycle,
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { layerClips } from "./layerClips";

const SMILE: IAutoMovieExpression = { preset: "happy", intensity: 1, blendshapes: null };

/** A clip that holds the same joint angles at every key time. */
function held(
  times: number[],
  joints: [AutoMovieHumanoidBone, number][],
  expression: IAutoMovieExpression | null = null,
  gaitCycle: IAutoMovieGaitCycle | null = null,
): IAutoMovieMotion {
  return {
    id: "region",
    skeleton: "rig",
    duration: times.at(-1)!,
    loop: "none",
    gaitCycle,
    keyframes: times.map((time: number): IAutoMovieKeyframe => ({
      time,
      pose: {
        skeleton: "rig",
        root: null,
        joints: joints.map(([bone, flexion]): IAutoMovieJointPose => ({ bone, flexion, abduction: null, twist: null })),
      },
      expression,
      easing: "linear",
      bezier: null,
    })),
  };
}

const flexion = (key: IAutoMovieKeyframe, bone: AutoMovieHumanoidBone): number | null | undefined =>
  key.pose.joints.find((j: IAutoMovieJointPose): boolean => j.bone === bone)?.flexion;

describe("layerClips", (): void => {
  test("unites disjoint joints and averages a joint both clips set", (): void => {
    const layered: IAutoMovieMotion = layerClips("perform:ana", [
      held([0, 1], [["spine", 10]]),
      held([0, 1], [["spine", 30], ["leftUpperLeg", 20]], SMILE),
    ]);
    assert.equal(layered.id, "perform:ana");
    assert.deepEqual(layered.keyframes.map((k: IAutoMovieKeyframe): number => k.time), [0, 1]);
    for (const key of layered.keyframes) {
      assert.equal(flexion(key, "spine"), 20);
      assert.equal(flexion(key, "leftUpperLeg"), 20);
      assert.equal(key.expression, SMILE);
      assert.equal(key.easing, "linear");
    }
  });

  test("pins one microsecond past an early end and releases the ended clip's joints", (): void => {
    const layered: IAutoMovieMotion = layerClips("perform:ana", [
      held([0, 2], [["spine", 10]]),
      held([0, 1], [["spine", 30]]),
    ]);
    assert.deepEqual(layered.keyframes.map((k: IAutoMovieKeyframe): number => k.time), [0, 1, 1 + 1e-6, 2]);
    assert.deepEqual(layered.keyframes.map((k: IAutoMovieKeyframe) => flexion(k, "spine")), [20, 20, 10, 10]);
    assert.equal(layered.duration, 2);
  });

  test("pins one microsecond before a late start, where the late clip claims nothing yet", (): void => {
    const layered: IAutoMovieMotion = layerClips("perform:ana", [
      held([0, 2], [["spine", 10]]),
      held([1, 2], [["leftHand", 40]]),
    ]);
    assert.deepEqual(layered.keyframes.map((k: IAutoMovieKeyframe): number => k.time), [0, 1 - 1e-6, 1, 2]);
    assert.deepEqual(layered.keyframes.map((k: IAutoMovieKeyframe) => flexion(k, "leftHand")), [undefined, undefined, 40, 40]);
  });

  test("keeps a lone stride clock and clears two", (): void => {
    const cycle: IAutoMovieGaitCycle = { period: 1, phaseAt: 0 };
    assert.deepEqual(
      layerClips("a", [held([0, 1], [["spine", 1]], null, cycle), held([0, 1], [["head", 1]])]).gaitCycle,
      cycle,
    );
    assert.equal(
      layerClips("a", [held([0, 1], [["spine", 1]], null, cycle), held([0, 1], [["head", 1]], null, cycle)]).gaitCycle,
      null,
    );
  });
});
