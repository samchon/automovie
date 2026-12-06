import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWork,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanReach,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A fixed wrist reach fits its authored keys once and replays them by action
 * seconds.
 *
 * Scenarios:
 *
 * 1. The right hand reaches a world wrist key, holds it, and returns to its
 *    posed entry wrist. Preparation reports four key fits.
 * 2. Repeated, reverse and shuffled reads reproduce the displayed elbow and
 *    wrist without another reported fit.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the fixed wrist, the key admission and the repeated reads.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares one reach part and observes the displayed arm and the public work observer.
 * @evidence contracts/development/testing.md#independent-expectations The authored wrist and the stored entry pose provide the two endpoint positions independently of the prepared limb track.
 */
export async function test_motions_compose_bend_default_replay(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entryContext = motionActionContext(body, {});
  const { entry } = entryContext;
  const armBones = body.poseResolution.prepareBones([
    "rightUpperArm",
    "rightLowerArm",
    "rightHand",
  ]);
  const bones: IAutoMovieResolvedBones = armBones.map(entry.pose);
  const shoulder: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const entryWrist: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
  const goal: IAutoMovieVector3 = {
    x: shoulder.x,
    y: shoulder.y - 0.25,
    z: shoulder.z + 0.35,
  };
  let fits: number = 0;
  const context: IAutoMovieMotionHumanActionContext = {
    ...entryContext,
    work: (done: IAutoMovieMotionHumanWork): void => {
      if (
        done.kind === "fit" &&
        done.command === "AutoMovieMotionHumanReach.arm"
      )
        ++fits;
    },
  };
  const phases = AutoMovieMotionHumanPhases.of(context, {
    approach: 0.6,
    hold: 0.5,
    release: 0.6,
  });
  const part = AutoMovieMotionHumanReach.arm(context, {
    phases,
    side: "right",
    elbow: { type: "strain" },
    stages: [
      {
        type: "goal",
        start: "contact",
        end: "release",
        goal: {
          effector: { type: "hand", side: "right", surface: "wrist" },
          target: {
            type: "world",
            transform: {
              position: goal,
              rotation: AutoMovieEngineQuaternion.identity(),
            },
          },
          align: "contact",
        },
      },
    ],
    back: "end",
  });
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [part],
  });
  TestValidator.equals("fits at start, contact, release and end", fits, 4);

  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  function armAt(t: number): IArm {
    const shown: IAutoMovieResolvedBones = armBones.map(
      display(read(t, [], undefined, entry.posture)),
    );
    return {
      elbow: shown[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition,
      wrist: shown[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
    };
  }
  const contact: number = phases.time("contact");
  const release: number = phases.time("release");
  const times: readonly number[] = [0, contact, release, motion.end];
  const forward: readonly IArm[] = times.map(armAt);
  TestValidator.predicate(
    "the wrist holds its world goal and returns to its entry",
    vclose(forward[0]!.wrist, entryWrist, 0.01) &&
      vclose(forward[1]!.wrist, goal, 0.01) &&
      vclose(forward[2]!.wrist, goal, 0.01) &&
      vclose(forward[3]!.wrist, entryWrist, 0.01),
  );
  TestValidator.predicate(
    "reverse and shuffled reads reproduce the elbow and the wrist",
    [3, 2, 1, 0, 1, 3, 0, 2, 1].every((i: number): boolean => {
      const actual: IArm = armAt(times[i]!);
      const expected: IArm = forward[i]!;
      return (
        vclose(actual.elbow, expected.elbow, 1e-9) &&
        vclose(actual.wrist, expected.wrist, 1e-9)
      );
    }),
  );
  TestValidator.equals("reading the motion fits no further keys", fits, 4);
}

/** Displayed endpoints of the forearm, world metres. */
interface IArm {
  elbow: IAutoMovieVector3;
  wrist: IAutoMovieVector3;
}
