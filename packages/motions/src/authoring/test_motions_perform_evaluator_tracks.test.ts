import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedCurve } from "../../../../tooling/test-runner/src/support/motions/preparedCurve";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { ZERO } from "../internal/reference-frames/ZERO";

/**
 * A prepared evaluator reads each track's polynomial and layers its posture.
 *
 * Scenarios:
 *
 * 1. A cubic joint track reads its own polynomial inside a segment, and holds
 *    its end values before its first key and after its last.
 * 2. The second of two segments owns the key they share.
 * 3. A root track turns its position and its heading with its live input.
 * 4. Adding tracks sum; a weight of one half halves an added track and blends a
 *    replacing hinge halfway.
 * 5. A track writes nothing outside its window.
 * 6. One prepared reader gives equal results in order, reversed and shuffled.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the polynomial, input frame, layering, window and replay cases.
 * @evidence contracts/development/testing.md#behavioral-verification Reads prepared joint and root tracks through the public evaluator.
 * @evidence contracts/development/testing.md#independent-expectations Derives the pose from the cubic, the cart transform and the weighted hinge angles.
 */
export async function test_motions_perform_evaluator_tracks(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function prepareKnee(
    tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
    end: number = 1,
  ): (t: number) => number | undefined {
    const inputs: readonly IAutoMovieMotionFrameSample[] = [];
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, {
      ...preparedMotion.part({ tracks }),
      end,
      interrupts: {},
    });
    return (t: number): number | undefined =>
      read(t, inputs).joints.rightLowerLeg?.[0];
  }

  // The segments use their own seconds. The last segment starts and ends at
  // 50, but extrapolating it past the last key at 1 would give a larger angle.
  const curved: IAutoMovieMotionHumanPreparedTrack = {
    type: "joint",
    bone: "rightLowerLeg",
    start: 0,
    end: 1.25,
    blend: "replace",
    angles: {
      times: [0.25, 0.75, 1],
      width: 3,
      degree: 3,
      coefficients: [1, 2, 3, 4, ...ZEROS, 50, -1, 4, 0, ...ZEROS],
    },
  };
  const knee: (t: number) => number | undefined = prepareKnee(
    [curved],
    curved.end,
  );
  const t: number = 0.3;
  TestValidator.predicate(
    "a segment reads its polynomial in its own seconds",
    nclose(knee(0.55)!, 1 + 2 * t + 3 * t ** 2 + 4 * t ** 3),
  );
  TestValidator.predicate("held before the first key", nclose(knee(0)!, 1));
  TestValidator.predicate(
    "the later segment owns its key",
    nclose(knee(0.75)!, 50),
  );
  TestValidator.predicate("held at the last key", nclose(knee(1)!, 50));
  TestValidator.predicate("held after the last key", nclose(knee(1.125)!, 50));

  // A root a metre ahead of a cart turned 90 degrees at (1, 0, 2).
  const cart: string = "cart";
  const turn = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const cartFrames: readonly IAutoMovieMotionFrameSample[] = [
    {
      transform: {
        position: { x: 1, y: 0, z: 2 },
        rotation: turn(90),
      },
      velocity: ZERO,
      angularVelocity: ZERO,
      acceleration: ZERO,
    },
  ];
  const readRiding = AutoMovieMotionHumanEvaluator.prepareRead(body, {
    ...preparedMotion.part({
      inputs: [{ name: cart, target: { type: "root", entity: cart } }],
      tracks: [
        {
          type: "root",
          start: 0,
          end: 1,
          input: cart,
          source: 0,
          position: preparedCurve.held(0, 0, 1),
          rotation: preparedCurve.yaw(1, 60),
        },
      ],
    }),
    end: 1,
    interrupts: {},
  });
  const riding: IAutoMovieMotionHumanPosture = readRiding(0.5, cartFrames);
  TestValidator.predicate(
    "the root rides its input",
    vclose(riding.root, { x: 2, y: 0, z: 2 }) && nclose(riding.yaw, 120),
  );

  const base: IAutoMovieMotionHumanPreparedTrack = joint(40, "replace");
  TestValidator.predicate(
    "added angles sum",
    nclose(prepareKnee([base, joint(10, "add")])(0.5)!, 50),
  );
  TestValidator.predicate(
    "a weight scales an added track",
    nclose(prepareKnee([base, joint(10, "add", 0.5)])(0.5)!, 45),
  );
  TestValidator.predicate(
    "a weight blends a replacing hinge",
    nclose(prepareKnee([base, joint(60, "replace", 0.5)])(0.5)!, 50),
  );
  const context = motionActionContext(body, {});
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "steady", length: 1, fixed: true }],
  });
  const added = AutoMovieMotionHumanPose.add(context, {
    phases,
    start: "start",
    end: "end",
    rise: 0.25,
    fall: 0.25,
    peak: 0.5,
    angles: { rightLowerLeg: [20, 0, 0] },
  });
  const authored = prepareKnee([base, ...added.tracks]);
  TestValidator.predicate(
    "an authored add reaches half weight at the end of its rise",
    nclose(authored(0.25)!, 50) && nclose(authored(0.75)!, 50),
  );
  const windowed: (t: number) => number | undefined = prepareKnee([
    joint(20, "replace"),
    { ...base, start: 0.2, end: 0.4 },
  ]);
  TestValidator.predicate(
    "a track writes at its start",
    nclose(windowed(0.2)!, 40),
  );
  TestValidator.predicate(
    "a track stops at its end",
    nclose(windowed(0.4)!, 20),
  );
  TestValidator.predicate(
    "a track leaves the underlying knee after its window",
    nclose(windowed(0.5)!, 20),
  );

  const seconds: readonly number[] = [0, 0.2, 0.4, 0.55, 0.75, 0.9, 1];
  const forward: (number | undefined)[] = seconds.map(knee);
  TestValidator.equals(
    "a reversed read is equal",
    [...seconds].reverse().map(knee).reverse(),
    forward,
  );
  const shuffled: (number | undefined)[] = [];
  for (const i of [3, 0, 6, 2, 5, 1, 4]) shuffled[i] = knee(seconds[i]!);
  TestValidator.equals("a shuffled read is equal", shuffled, forward);
}

const ZEROS: readonly number[] = [0, 0, 0, 0, 0, 0, 0, 0];

/** A knee held at a flexion. */
function joint(
  flexion: number,
  blend: "replace" | "add",
  weight?: number,
): IAutoMovieMotionHumanPreparedTrack {
  return {
    type: "joint",
    bone: "rightLowerLeg",
    start: 0,
    end: 1,
    blend,
    angles: preparedCurve.held(flexion, 0, 0),
    ...(weight === undefined ? {} : { weight: preparedCurve.held(weight) }),
  };
}
