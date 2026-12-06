import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanReach,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanReach,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * A target's distance from a limb's reach, before any posing.
 *
 * On a trained m-average performer standing facing +Z, with the right
 * shoulder's place read by forward kinematics of the entry pose:
 *
 * Scenarios:
 *
 * 1. A target 0.3 m straight ahead of the shoulder reads that distance; the
 *    reach is the arm with its elbow flexed 30 degrees (the default margin)
 *    plus the palm's distance from the wrist; the slack is their difference,
 *    positive, and neither a lean nor a step is needed.
 * 2. The travel is the palm's straight-line distance from where the entry
 *    pose holds it to the target.
 * 3. A margin of 0.9 of the arm makes the reach 0.9 arm's lengths plus the
 *    palm's distance.
 * 4. A target 1.15 reaches ahead is beyond reach: the lean is the least that
 *    brings it back within reach (the tipped shoulder lies the reach from
 *    it), at most the default 45 degrees, and the step is 0.
 * 5. A target three reaches ahead needs more than the lean: the lean is 45
 *    degrees and the step is what is left beyond reach there.
 * 6. A glove worn on the right hand with its origin at the wrist adds no
 *    extent to the reach, and its travel runs from the wrist.
 * 7. A leg leans nothing: its step is the whole shortfall.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the distance, the reach, the margin, the travel, the lean, the step and the leg.
 * @evidence contracts/development/testing.md#behavioral-verification Measures world targets placed off the shoulder and the hip through the owner.
 * @evidence contracts/development/testing.md#independent-expectations The reach is the law of cosines by hand, and the lean is checked by rotating the shoulder about the hips.
 */
export async function test_motions_authoring_reach_measure(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { posture },
  );
  const bones: IAutoMovieResolvedBones = body.poseResolution.prepareBones([
    "hips",
    "rightUpperArm",
    "rightHand",
    "rightUpperLeg",
  ]).map(context.entry.pose);
  const shoulder: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const upper: number = body.measure.upperArm;
  const fore: number = body.measure.forearm;
  const palm: number = AutoMovieEngineVector3.length(
    body.surfaces.sockets.palmRight.point,
  );
  const bent: number = Math.sqrt(
    upper * upper + fore * fore + 2 * upper * fore * Math.cos(Math.PI / 6),
  );
  function world(point: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
    return {
      type: "world",
      transform: {
        position: point,
        rotation: AutoMovieEngineQuaternion.identity(),
      },
    };
  }
  function ahead(distance: number): IAutoMovieVector3 {
    return { x: shoulder.x, y: shoulder.y, z: shoulder.z + distance };
  }

  const near: IAutoMovieMotionHumanReach.IMeasured =
    AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: "rightArm",
      side: "right",
      target: world(ahead(0.3)),
    })(0);
  TestValidator.predicate(
    "a near target reads its distance, the bent arm's reach and no recourse",
    nclose(near.distance, 0.3) &&
      nclose(near.reach, bent + palm) &&
      nclose(near.slack, bent + palm - 0.3) &&
      near.lean === 0 &&
      near.step === 0,
  );
  const held: IAutoMovieVector3 = AutoMovieMotionHumanHandFrame.prepareOf(
    body,
    "right",
    "palm",
  )(bones).point;
  TestValidator.predicate(
    "the travel is the palm's distance from its entry place",
    nclose(
      near.travel,
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(ahead(0.3), held),
      ),
    ),
  );
  const shared: IAutoMovieMotionHumanReach.IMeasured =
    AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: "rightArm",
      side: "right",
      target: world(ahead(0.3)),
      margin: { type: "share", share: 0.9 },
    })(0);
  TestValidator.predicate(
    "a share margin reaches that share of the arm",
    nclose(shared.reach, 0.9 * (upper + fore) + palm),
  );

  const reach: number = bent + palm;
  const measureAhead: (point: IAutoMovieVector3) => IAutoMovieMotionHumanReach.IMeasured =
    AutoMovieMotionHumanReach.prepareMeasurePoint(context, {
      limb: "rightArm",
      side: "right",
    });
  const leaning: IAutoMovieMotionHumanReach.IMeasured = measureAhead(
    ahead(1.15 * reach),
  );
  const pivot: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const lever: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    shoulder,
    pivot,
  );
  const pitch: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  function tippedDistance(distance: number, degrees: number): number {
    const tipped: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      pivot,
      AutoMovieEngineQuaternion.rotateVector(pitch(degrees), lever),
    );
    return AutoMovieEngineVector3.distance(ahead(distance), tipped);
  }
  TestValidator.predicate(
    "a lean closes a target just beyond reach, with no step",
    leaning.slack < 0 &&
      leaning.lean > 0 &&
      leaning.lean <= 45 &&
      leaning.step === 0 &&
      nclose(tippedDistance(1.15 * reach, leaning.lean), reach, 0.0002),
  );
  const stepping: IAutoMovieMotionHumanReach.IMeasured = measureAhead(
    ahead(3 * reach),
  );
  TestValidator.predicate(
    "a far target leans the limit and steps the rest",
    stepping.lean === 45 &&
      stepping.step > 0 &&
      nclose(stepping.step, tippedDistance(3 * reach, 45) - reach),
  );

  const wrist: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex.rightHand]!;
  const gloved: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture,
      pose: context.entry.pose,
      props: [
        {
          subject: "glove",
          frame: {
            position: wrist.worldPosition,
            rotation: wrist.worldRotation,
          },
          points: {},
          worn: {
            subject: "a",
            bone: "rightHand",
            offset: {
              position: { x: 0, y: 0, z: 0 },
              rotation: AutoMovieEngineQuaternion.identity(),
            },
          },
        },
      ],
    },
  );
  const worn: IAutoMovieMotionHumanReach.IMeasured =
    AutoMovieMotionHumanReach.prepareMeasure(gloved, {
      limb: "rightArm",
      side: "right",
      target: world(ahead(0.3)),
      effector: { type: "worn", prop: "glove" },
    })(0);
  TestValidator.predicate(
    "a worn point at the wrist travels from the wrist and adds no extent",
    nclose(worn.reach, bent) &&
      nclose(
        worn.travel,
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(ahead(0.3), wrist.worldPosition),
        ),
      ),
  );

  const hip: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.rightUpperLeg]!.worldPosition;
  const leg: IAutoMovieMotionHumanReach.IMeasured =
    AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: "rightLeg",
      side: "right",
      target: world({ x: hip.x, y: hip.y, z: hip.z + 3 }),
    })(0);
  TestValidator.predicate(
    "a leg leans nothing and steps the whole shortfall",
    leg.slack < 0 && leg.lean === 0 && nclose(leg.step, -leg.slack),
  );
}
