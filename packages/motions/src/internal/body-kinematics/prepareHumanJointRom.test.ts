import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanJointRom } from "./prepareHumanJointRom";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";

/** Rounding of a range projection and its overshoot, degrees. */
const ROUNDING: number = 1e-6;

/** Joints of every kind: hinges, ball joints and the spine's segments. */
const BONES: readonly AutoMovieHumanoidBone[] = [
  "leftUpperArm",
  "leftLowerArm",
  "leftHand",
  "leftUpperLeg",
  "leftLowerLeg",
  "leftFoot",
  "spine",
  "neck",
];

/** Clinical angles past every one of those joints' ranges. */
const WILD: readonly [number, number, number] = [170, 120, 170];

/** Clinical angles inside every one of them: a small flexion alone. */
const MILD: readonly [number, number, number] = [10, 0, 0];

/*
 * The body's range of motion: `prepareHumanJointRom` reads how far a joint's
 * clinical angles lie outside its range, degrees, zero inside; the body's ROM
 * projection (`prepareHumanPostureProjection`) brings every joint of a pose
 * into its range, leaves a joint already inside unchanged, and projecting twice
 * is projecting once.
 *
 * The body is built whole (`humanFixtureBody`): the ranges are its rig's
 * constraints.
 *
 * Scenarios, the average man's arm, leg, spine and neck joints:
 *
 * 1. At (170, 120, 170) degrees every joint overshoots its range; at a 10-degree
 *    flexion none does.
 * 2. Projected, every joint of the wild pose has no overshoot.
 * 3. Projecting the projected pose changes no angle.
 * 4. The mild pose projects onto itself.
 */
test("reads zero excess inside the range, positive outside, and the projection is idempotent", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rom: ReturnType<typeof prepareHumanJointRom> =
    prepareHumanJointRom(body);
  const project: (pose: IAutoMoviePose) => IAutoMoviePose = body.projection;

  // 1. The overshoot reader.
  assert.ok(BONES.every(
      (bone: AutoMovieHumanoidBone): boolean =>
        rom(bone)(WILD) > ROUNDING && nclose(rom(bone)(MILD), 0, ROUNDING),
    ), "past the range and inside it");

  // 2. Into range.
  const projected: IAutoMoviePose = project(pose(body, WILD));
  function joint(
    of: IAutoMoviePose,
    bone: AutoMovieHumanoidBone,
  ): IAutoMovieJointPose {
    return of.joints.find(
      (j: IAutoMovieJointPose): boolean => j.bone === bone,
    )!;
  }
  assert.ok(BONES.every((bone: AutoMovieHumanoidBone): boolean =>
      nclose(rom(bone)(angles(joint(projected, bone))), 0, ROUNDING),
    ), "every projected joint within its range");

  // 3. Idempotent.
  const twice: IAutoMoviePose = project(projected);
  function same(a: IAutoMoviePose, b: IAutoMoviePose): boolean {
    return BONES.every((bone: AutoMovieHumanoidBone): boolean => {
      const x: number[] = angles(joint(a, bone));
      const y: number[] = angles(joint(b, bone));
      return x.every((v: number, i: number): boolean =>
        nclose(v, y[i]!, ROUNDING),
      );
    });
  }
  assert.ok(same(twice, projected), "projecting twice is once");

  // 4. Inside, unchanged.
  const mild: IAutoMoviePose = pose(body, MILD);
  assert.ok(same(project(mild), mild), "a pose in range is left as it is");
});

/** A pose of the bones at the same clinical angles. */
function pose(
  body: IAutoMovieMotionHumanBody,
  angles: readonly [number, number, number],
): IAutoMoviePose {
  return {
    skeleton: body.skeleton.id,
    root: null,
    joints: BONES.map(
      (bone: AutoMovieHumanoidBone): IAutoMovieJointPose => ({
        bone,
        flexion: angles[0],
        abduction: angles[1],
        twist: angles[2],
      }),
    ),
  };
}

/** A joint's clinical angles, a missing one read as NaN so it never matches. */
function angles(joint: IAutoMovieJointPose): [number, number, number] {
  return [joint.flexion ?? NaN, joint.abduction ?? NaN, joint.twist ?? NaN];
}
