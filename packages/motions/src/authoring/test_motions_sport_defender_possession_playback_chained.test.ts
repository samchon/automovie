import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { stockCourtBall } from "../../../../tooling/test-runner/src/support/motions/stockCourtBall";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Carry each rebound endpoint into the next push and aim the last release
 * from the hand the composed motion displays.
 *
 * Scenarios:
 *
 * 1. Two bounces return the sphere to a moving wrist in one action. Both
 *    finite grip windows use the incoming flight's exact endpoint and both
 *    centres reach their original registration in the displayed grip.
 * 2. The final timed aim is planned on the base alone. The displayed reach
 *    moves its release; the flight still reaches its authored world target.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios state how the two rebounds transfer custody and how the last release reaches its world target.
 * @evidence contracts/development/testing.md#behavioral-verification Public performance flight and bone readers expose the two custody transfers and the final released flight.
 * @evidence contracts/development/testing.md#independent-expectations The initial grip registration and fixed world target independently determine the expected rebound and final flight positions.
 */
export async function test_motions_sport_defender_possession_playback_chained(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const ball = stockCourtBall();
  const sphere = ball.shapes?.find((shape) => shape.kind === "sphere");
  assert.ok(sphere?.kind === "sphere");
  const target: IAutoMovieVector3 = { x: 0.65, y: 1.12, z: 1.7 };
  const flightSeconds: number = 0.44;
  const defender: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject("defender")
    .play({
      name: "repeat-rebound",
      params: {},
      template: (context): IAutoMovieMotionHumanPrepared => {
        const phases = AutoMovieMotionHumanPhases.sequence(context, {
          phases: [
            { name: "wait", length: 0.32, fixed: true },
            { name: "first", length: 0.37, fixed: true },
            { name: "firstBack", length: 0.13, fixed: true },
            { name: "second", length: 0.36, fixed: true },
            { name: "secondBack", length: 0.25, fixed: true },
            { name: "shot", length: 0.65, fixed: true },
          ],
        });
        const base: IAutoMovieMotionHumanPreparedPart =
          AutoMovieMotionHumanBase.entered(context, { phases });
        const under: IAutoMovieMotionHumanActionContext =
          AutoMovieMotionHumanAuthoring.over(context, [base]);
        const wrist: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
          context, { target: { type: "link", link: "rightHand" } },
        )(0);
        const moving: IAutoMovieMotionHumanPreparedPart =
          AutoMovieMotionHumanReach.arm(under, {
            phases,
            side: "right",
            start: "first",
            recourse: [],
            stages: [
              { time: "firstBack", y: 0.09, z: 0.04 },
              { time: "second", y: 0.02, z: 0.06 },
              { time: "secondBack", y: 0.06, z: 0.09 },
              { time: "shot", y: 0.13, z: 0.1 },
            ].map(({ time, y, z }) => ({
              type: "goal",
              start: time,
              goal: {
                effector: { type: "hand", side: "right", surface: "wrist" },
                target: {
                  type: "world",
                  transform: {
                    position: AutoMovieEngineVector3.add(wrist.position, { x: 0, y, z }),
                    rotation: wrist.rotation,
                  },
                },
                align: "frame",
              },
            })),
          });
        const acted: IAutoMovieMotionHumanActionContext =
          AutoMovieMotionHumanAuthoring.over(under, [moving]);
        return AutoMovieMotionHumanAuthoring.prepare(context, {
          phases,
          base,
          parts: [
            moving,
            AutoMovieMotionHumanCustody.launch(acted, {
              phases, prop: "ball", sides: ["right"], time: "first",
              aim: { type: "rebound", time: "firstBack" },
            }),
            AutoMovieMotionHumanCustody.launch(acted, {
              phases, prop: "ball", sides: ["right"], start: "firstBack", time: "second",
              aim: { type: "rebound", time: "secondBack" },
            }),
            AutoMovieMotionHumanCustody.launch(under, {
              phases, prop: "ball", sides: ["right"], start: "secondBack", time: "shot",
              aim: {
                type: "target", duration: flightSeconds, tolerance: 0,
                target: {
                  type: "world",
                  transform: { position: target, rotation: AutoMovieEngineQuaternion.identity() },
                },
              },
            }),
          ],
        });
      },
    });
  const performance: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance(
    {
      seed: "moving-rebounds",
      performers: [
        {
          subject: "defender",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "elite" },
        },
      ],
      props: [
        {
          ...ball,
          held: { subject: "defender", side: "right", site: "grip" },
        },
      ],
      composition: defender.node,
    },
  );
  const [first, second, shot] = performance.flights("ball");
  assert.ok(first && second && shot);
  const prop = performance.prop("ball");
  const bones = performance.bones("defender");
  function wrist(t: number): IAutoMovieRigidTransform {
    const hand: IAutoMovieResolvedBone = bones(
      t,
    )[AutoMovieEngineBoneIndex.rightHand]!;
    return { position: hand.worldPosition, rotation: hand.worldRotation };
  }
  const offset: IAutoMovieVector3 = AutoMovieEngineRigidTransform.prepareLocalPoint(wrist(0))(
    AutoMovieEngineRigidTransform.preparePoint(prop(0))(
      sphere.transform.position,
    ),
  );
  for (const flight of [first, second]) {
    const end: number | undefined = flight.supersededAt;
    assert.ok(end !== undefined && flight.contact?.struck.kind === "ground");
    assert.ok(vclose(flight.frame(end).position, prop(end).position, 1e-9));
    assert.ok(
      vclose(prop(end - 1e-4).position, prop(end + 1e-4).position, 0.015),
    );
    const centre: IAutoMovieVector3 =
      AutoMovieEngineRigidTransform.preparePoint(prop(end))(
        sphere.transform.position,
      );
    assert.ok(
      vclose(
        centre,
        AutoMovieEngineRigidTransform.preparePoint(wrist(end))(offset),
        0.005,
      ),
      "each rebound returns the sphere to the displayed grip registration",
    );
  }
  assert.ok(
    AutoMovieEngineVector3.distance(shot.published.point, shot.frame(shot.launch).position) > 0.04,
    "the composed wrist moves the displayed release away from its planned origin",
  );
  assert.ok(vclose(shot.at(flightSeconds).position, target, 1e-6));
}
