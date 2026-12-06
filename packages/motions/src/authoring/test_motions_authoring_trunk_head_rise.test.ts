import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanDefaults,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanTrunk,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";

/**
 * Reach a forehead goal by rising over both forefoot pivots.
 *
 * Scenarios:
 *
 * 1. A reference heel raise lifts the locked trunk's forehead more than
 *    25 mm. The standing chain alone refuses the same world target.
 * 2. The rise recourse reaches the reference forehead and keeps both
 *    displayed toe joints within the plant slip bound.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the constrained reach and foot-placement requirements.
 * @evidence contracts/development/testing.md#behavioral-verification Calls Trunk.head and evaluates its public prepared part on a stored body.
 * @evidence contracts/development/testing.md#independent-expectations Derives the reference lift from the displayed ankle-to-toe lever under a rigid 15-degree rotation, then checks the forehead and both pivot positions independently.
 */
export async function test_motions_authoring_trunk_head_rise(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const bounds: IAutoMovieMotionHumanLimits.IRange = { minimum: 0, maximum: 0 };
  const locked: IAutoMovieMotionHumanLimits.IJoint = {
    flexion: bounds,
    abduction: bounds,
    twist: bounds,
  };
  const rigid = AutoMovieMotionHumanBody.narrow(body, {
    spine: locked,
    chest: locked,
    upperChest: locked,
    neck: locked,
    head: locked,
  });
  const initial = motionActionContext(body, {}).entry.posture;
  const rest: readonly [number, number, number] = [0, 0, 0];
  const posture: IAutoMovieMotionHumanPosture = {
    ...initial,
    joints: {
      ...initial.joints,
      spine: rest,
      chest: rest,
      upperChest: rest,
      neck: rest,
      head: rest,
    },
  };
  const context = motionActionContext(rigid, {}, { posture });
  const phases = AutoMovieMotionHumanPhases.of(context, {
    approach: 0.4,
    hold: 0.4,
    release: 0.4,
  });
  const display = AutoMovieMotionHumanPosture.prepareDisplay(rigid);
  const bones = rigid.poseResolution.prepareBones([
    "head",
    "leftFoot",
    "rightFoot",
    "leftToes",
    "rightToes",
  ]);
  const entry: IAutoMovieResolvedBones = bones.map(display(posture));
  const region = rigid.surfaces.regions.forehead;
  function forehead(pose: IAutoMovieResolvedBones): IAutoMovieVector3 {
    const head = pose[AutoMovieEngineBoneIndex[region.bone]]!;
    return AutoMovieEngineVector3.add(
      head.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(head.worldRotation, region.point),
    );
  }
  const sides = ["left", "right"] as const;
  const lifted = sides.map((side): IAutoMovieVector3 => {
    const ankle = entry[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
    const pivot = entry[AutoMovieEngineBoneIndex[`${side}Toes`]]!.worldPosition;
    const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      ankle.worldRotation,
      { x: 1, y: 0, z: 0 },
    );
    const lever: IAutoMovieVector3 =
      AutoMovieEngineVector3.subtract(ankle.worldPosition, pivot);
    const turn = AutoMovieEngineQuaternion.prepareAxisAngle(axis)(15);
    return AutoMovieEngineVector3.subtract(
      AutoMovieEngineQuaternion.rotateVector(turn, lever),
      lever,
    );
  });
  const raise: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(lifted[0]!, lifted[1]!),
    0.5,
  );
  const position: IAutoMovieVector3 =
    AutoMovieEngineVector3.add(forehead(entry), raise);
  function headAt(recourse?: readonly "rise"[]): IAutoMovieMotionHumanPreparedPart {
    return AutoMovieMotionHumanTrunk.head(context, {
      phases,
      start: "start",
      time: "contact",
      holdEnd: "release",
      end: "end",
      goal: {
        effector: { type: "head", point: "forehead" },
        target: {
          type: "world",
          transform: {
            position,
            rotation: AutoMovieEngineQuaternion.identity(),
          },
        },
      },
      ...(recourse === undefined ? {} : { recourse }),
    });
  }
  const standing = captureRefusal(AutoMovieMotionHumanRefusal, () => headAt());
  TestValidator.predicate(
    "standing cannot reach the raised forehead goal",
    raise.y > 0.025 && standing?.kind === "reach" && standing.axis === "goal.target",
  );
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: preparedMotion.part(),
    parts: [headAt(["rise"])],
  });
  const evaluate = AutoMovieMotionHumanEvaluator.prepareRead(rigid, motion);
  const at: number = (phases.time("contact") + phases.time("release")) / 2;
  const shown: IAutoMovieResolvedBones = bones.map(
    display(evaluate(at, [], undefined, posture)),
  );
  const tolerance: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "contact.point",
  }).value;
  TestValidator.predicate(
    "the displayed forehead reaches the reference heel raise",
    AutoMovieEngineVector3.distance(forehead(shown), position) <= tolerance,
  );
  for (const side of sides) {
    const pivot: number = AutoMovieEngineBoneIndex[`${side}Toes`];
    TestValidator.predicate(
      `the ${side} toe joint stays at its planted pivot`,
      AutoMovieEngineVector3.distance(
        shown[pivot]!.worldPosition,
        entry[pivot]!.worldPosition,
      ) <= AutoMovieEngineFilmTolerance.SLIP,
    );
  }
}
