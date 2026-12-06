import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { prepareWindmillSportBallThrow } from "../internal/ball-delivery/prepareWindmillSportBallThrow";
import { assertTakeClean } from "../../../../test/src/support/motions/assertTakeClean";
import { humanFixtureBody } from "../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { nclose } from "../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

/**
 * Play the bounded windmill producer through normal film placement.
 *
 * Scenarios:
 *
 * 1. The wrist passes in front of, above and behind the shoulder in order.
 *    It then advances below the throwing hip through release on the arm's
 *    forward reach.
 * 2. The lead ankle stays at its advanced plant while the drive foot drags
 *    forward. The film carries the ball at its grip until launch and flies
 *    it through the intended world point after release.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the arm landmarks, supported drag and displayed custody checked.
 * @evidence contracts/development/testing.md#behavioral-verification Admits the staged producer in a placed film and reads the bones, launch, ball frames and take verdicts.
 * @evidence contracts/development/testing.md#independent-expectations Uses the authored clock, stride and world aim, underhip geometry and the entered wrist's material offset.
 */
export async function test_motions_sport_windmill_ball_display(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const model = AutoMovieArchetypeSphericalBall.create({
    id: "ball",
    kind: "softball",
  });
  const shapes = model.shapes();
  const sphere = shapes[0];
  if (sphere?.kind !== "sphere") throw new Error("The softball needs a sphere.");
  const sphereCentre: IAutoMovieVector3 = sphere.transform.position;
  const ball: IAutoMovieMotionHumanProp = {
    subject: "ball",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    affordances: model.affordances,
    shapes,
    body: model.body,
    held: { subject: "pitcher", side: "right", site: "grip" },
  };
  const stride: number = 0.22;
  const target: IAutoMovieVector3 = { x: 0, y: 0.6, z: 1.9 };
  const take: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
    seed: "windmill-ball-display",
    performers: [{ subject: "pitcher", body, at: { x: 0, y: 0, z: 0 }, yaw: 0,
      proficiency: { type: "level", level: "trained" } }],
    props: [ball],
    composition: AutoMovieMotionHumanChain.subject("pitcher").play({
      name: "throwObject",
      anchor: "pitch",
      template: prepareWindmillSportBallThrow,
      params: { side: "right", ball: ball.subject, stride, target },
    }).node,
  });
  const [flight] = take.flights(ball.subject);
  if (flight === undefined) throw new Error("The windmill should launch the softball.");
  const release: number = 3.11;
  TestValidator.predicate(
    "windmill release cue",
    nclose(flight.launch, release, 1e-9),
  );
  const bones: (time: number) => IAutoMovieResolvedBones = take.bones(
    "pitcher",
  );
  const show: (time: number) => IAutoMovieRigidTransform = take.prop(
    ball.subject,
  );
  const hand: number = AutoMovieEngineBoneIndex.rightHand;
  const shoulder: number = AutoMovieEngineBoneIndex.rightUpperArm;
  const hip: number = AutoMovieEngineBoneIndex.rightUpperLeg;
  const lead: number = AutoMovieEngineBoneIndex.leftFoot;
  const drive: number = AutoMovieEngineBoneIndex.rightFoot;
  const front: IAutoMovieResolvedBones = bones(0.67);
  const apex: IAutoMovieResolvedBones = bones(1.34);
  const planted: IAutoMovieResolvedBones = bones(2.01);
  const delivered: IAutoMovieResolvedBones = bones(release);
  TestValidator.predicate("the arm passes front, above, then rear",
    front[hand]!.worldPosition.z > front[shoulder]!.worldPosition.z &&
    apex[hand]!.worldPosition.y > apex[shoulder]!.worldPosition.y &&
    planted[hand]!.worldPosition.z < planted[shoulder]!.worldPosition.z);
  const wrist: IAutoMovieVector3 = delivered[hand]!.worldPosition;
  const before: IAutoMovieResolvedBones = bones(release - 1 / 24);
  const after: IAutoMovieResolvedBones = bones(release + 1 / 24);
  TestValidator.predicate("the wrist advances below the hip through launch",
    wrist.y < delivered[hip]!.worldPosition.y &&
    before[hand]!.worldPosition.z < wrist.z &&
    wrist.z < after[hand]!.worldPosition.z &&
    wristForward(before) < wristForward(delivered) &&
    wristForward(delivered) < wristForward(after));

  const opening: IAutoMovieResolvedBones = bones(0);
  const leadAtEntry: IAutoMovieVector3 = opening[lead]!.worldPosition;
  const landing: IAutoMovieVector3 = {
    ...leadAtEntry,
    z: leadAtEntry.z + stride,
  };
  TestValidator.predicate("the lead ankle reaches its advanced plant before the drag",
    vclose(planted[lead]!.worldPosition, landing, AutoMovieEngineFilmTolerance.SITE) &&
    vclose(planted[drive]!.worldPosition, opening[drive]!.worldPosition, AutoMovieEngineFilmTolerance.SLIP));
  TestValidator.predicate("the lead ankle holds while the drive foot advances",
    vclose(delivered[lead]!.worldPosition, planted[lead]!.worldPosition, AutoMovieEngineFilmTolerance.SLIP) &&
    delivered[drive]!.worldPosition.z > planted[drive]!.worldPosition.z + AutoMovieEngineFilmTolerance.SITE);
  TestValidator.predicate("the ball stays in the same material grip to release",
    vclose(gripAt(0), gripAt(1.34), AutoMovieEngineFilmTolerance.SITE) &&
    vclose(gripAt(0), gripAt(release), AutoMovieEngineFilmTolerance.SITE));

  const launch: IAutoMovieVector3 = centre(release);
  const { origin, velocity } = flight.projectile;
  TestValidator.predicate(
    "the flight starts at the displayed ball centre",
    vclose(origin, launch, AutoMovieEngineFilmTolerance.RIGID),
  );
  const arrival: number = release + (target.z - origin.z) / velocity.z;
  TestValidator.predicate("the ball passes through the shallow world aim",
    release < arrival && arrival < Math.min(take.end, flight.end) &&
    vclose(centre(arrival), target, AutoMovieEngineFilmTolerance.SITE));
  assertTakeClean("the staged softball windmill", take);

  function wristForward(pose: IAutoMovieResolvedBones): number {
    return pose[hand]!.worldPosition.z - pose[shoulder]!.worldPosition.z;
  }

  function centre(time: number): IAutoMovieVector3 {
    const frame: IAutoMovieRigidTransform = show(time);
    return AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, sphereCentre),
    );
  }

  function gripAt(time: number): IAutoMovieVector3 {
    const wrist: IAutoMovieResolvedBone = bones(time)[hand]!;
    return AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(wrist.worldRotation),
      AutoMovieEngineVector3.subtract(centre(time), wrist.worldPosition),
    );
  }
}
