import {
  AutoMovieEngineAir,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineGravity,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCatchObject,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPreparedHold,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropHold,
  IAutoMovieMotionPropLaunch,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanIntercept } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { stageCatch } from "../internal/prop-interception/stageCatch";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { stockCourtBall } from "../../../../tooling/test-runner/src/support/motions/stockCourtBall";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";

/**
 * The staged two-hand catch reserves its ball at the observed interception.
 *
 * Scenarios:
 *
 * 1. A prepared drag-free flight from a 1.28 m centre crosses the receiver's
 *    reachable centre, 1.33 m high and 0.72 m ahead, 0.4 s after release. Both
 *    palms reserve that same launch at interception and share its capture.
 * 2. At the previous 48 Hz sample neither hand intersects the sphere. At
 *    interception both posed hands are tangent to the material ball.
 * 3. The authoring command publishes the same clock and both captured holds.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the flight, the two-hand reservation and the geometric contact it requires.
 * @evidence contracts/development/testing.md#behavioral-verification Plans one catch against a prepared ball flight and reads the two hold claims and the displayed hand colliders.
 * @evidence contracts/development/testing.md#independent-expectations The source releases at 0.4 s and arrives 0.4 s later by the gravity equation; the stock sphere's measured radius bounds each posed hand.
 */
export async function test_motions_sport_stock_court_receive(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const ball = stockCourtBall();
  const intercept: number = 0.4;
  const catchParams: IAutoMovieMotionHumanCatchObject.IStageParams = {
    partner: "pass",
    ball: ball.subject,
    hands: "two",
    intercept,
  };
  const shape: IAutoMoviePhysicalShapeSphere = ball.shapes!.find(
    (
      candidate: IAutoMoviePhysicalShape,
    ): candidate is IAutoMoviePhysicalShapeSphere =>
      candidate.kind === "sphere",
  )!;
  const sphere: NonNullable<IAutoMovieMotionPropLaunch["sphere"]> = {
    centre: shape.transform.position,
    radius: shape.radius,
  };
  const origin: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    { x: 0, y: 1.28, z: 0.42 },
    sphere.centre,
  );
  const release: number = 0.4;
  const start: number = 0.29;
  const velocity: IAutoMovieVector3 = {
    x: 0,
    y: 0.05 / intercept + (AutoMovieEngineGravity.STANDARD * intercept) / 2,
    z: 0.72 / intercept,
  };
  const launch: IAutoMovieMotionPropLaunch = {
    prop: "ball",
    time: release,
    point: origin,
    velocity,
    sphere,
  };
  const projectile = AutoMovieEngineAir.prepareProjectile({
    origin,
    velocity,
    gravity: AutoMovieEngineGravity.DOWN,
  });
  function frame(seconds: number): IAutoMovieRigidTransform {
    return {
      position: projectile(Math.max(0, seconds - release)).position,
      rotation: ball.frame.rotation,
    };
  }
  const context =
    motionActionContext<IAutoMovieMotionHumanCatchObject.IStageParams>(
      body,
      catchParams,
      {
        subject: "receiver",
        at: { x: 0, y: 0, z: 1.57 },
        yaw: 180,
        offset: start,
        seed: "court-witness",
        props: [ball],
        actions: {
          pass: {
            subject: "passer",
            name: "ballSport",
            family: "ballSport",
            params: { kind: "chestPass" },
            offset: 0,
            entryTime: 0,
            end: 1,
            motion: {
              ...preparedMotion.part({ launches: [launch] }),
              end: 1,
              interrupts: {},
            },
          },
        },
      },
    );
  const staged: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCatchObject.IStageParams> = {
    ...context,
    prop: (name: string): IAutoMovieMotionHumanPropReader => ({
      ...context.prop(name),
      frame,
      flightApproach: (
        seconds: number,
        before: number,
      ): IAutoMovieMotionHumanPropReader.IFlightApproach => ({
        launch,
        frame: frame(seconds),
        before: frame(before),
        sample: frame,
      }),
    }),
  };
  const plan: IAutoMovieMotionHumanCatchObject.IPlan = stageCatch.plan(staged);
  function at(name: string): number {
    return (
      plan.events.find(
        (event: IAutoMovieMotionEvent): boolean => event.name === name,
      )!.time
    );
  }
  const contact: number = at("contact");
  const contactAt: number = start + contact;
  TestValidator.predicate(
    "the interception and give land on the prepared flight",
    nclose(contactAt, 0.8, 1e-10) &&
      nclose(at("secured") - contact, 0.15, 1e-10),
  );
  const holds: readonly IAutoMovieMotionPropHold[] = plan.holds ?? [];
  TestValidator.equals(
    "one reservation per catching hand",
    holds.map(
      (hold: IAutoMovieMotionPropHold): AutoMovieHumanSide => hold.side,
    ),
    ["left", "right"],
  );
  TestValidator.predicate(
    "both palms take the same launch at interception",
    holds.every(
      (hold: IAutoMovieMotionPropHold): boolean =>
        hold.prop === "ball" &&
        nclose(hold.start * plan.end, contact, 1e-10) &&
        hold.capture?.launch === launch &&
        hold.capture?.reception === "palms" &&
        hold.capture?.handContactStart === contactAt &&
        hold.capture.matches(frame(contactAt)),
    ),
  );

  const display = motionActionContext.prepareDisplay(body);
  const hands = (["left", "right"] as const).map((side) => ({
    side,
    colliders: body.colliders.segments
      .filter((segment) => handSegment(segment, side))
      .map((segment) => ({
        segment,
        distances: segment.shapes.map(
          AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance,
        ),
      })),
  }));
  for (const seconds of [contact - 1 / 48, contact]) {
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      frame(start + seconds).position,
      sphere.centre,
    );
    const { bones } = display(plan.posture(seconds));
    for (const { side, colliders } of hands) {
      let distance: number = Infinity;
      for (const { segment, distances } of colliders) {
        const index: number =
          AutoMovieEngineBoneIndex[segment.bone as IAutoMovieResolvedBone["bone"]];
        const bone: IAutoMovieResolvedBone = bones[index]!;
        const pose: IAutoMovieRigidTransform = {
          position: AutoMovieEngineVector3.add(
            bone.worldPosition,
            AutoMovieEngineQuaternion.rotateVector(
              bone.worldRotation,
              segment.offset,
            ),
          ),
          rotation: AutoMovieEngineQuaternion.multiply(
            bone.worldRotation,
            segment.rotation,
          ),
        };
        for (const place of distances)
          distance = Math.min(distance, place(pose)(centre, centre));
      }
      TestValidator.predicate(
        `${side} hand stays clear on approach and touches at interception`,
        seconds === contact
          ? nclose(distance, sphere.radius, 1e-6)
          : distance >= sphere.radius - 1e-6,
      );
    }
  }

  const paired: IAutoMovieMotionHumanIntercept.IPreparedPaired =
    AutoMovieMotionHumanIntercept.preparePaired(staged, {
      partner: "pass",
      ball: "ball",
      intercept,
    });
  const pairedContact: number = paired.phases.time("contact");
  TestValidator.predicate(
    "the public command places contact and the turn of the give",
    nclose(start + pairedContact, release + intercept, 1e-10) &&
      nclose(paired.phases.time("secured") - pairedContact, 0.15, 1e-10),
  );
  TestValidator.equals(
    "the public part assigns both palms to the launch",
    paired.part.holds.map(({ side }) => side),
    ["left", "right"],
  );
  TestValidator.predicate(
    "both prepared receipts start on the flight frame",
    paired.part.holds.every(
      (hold: IAutoMovieMotionHumanPreparedHold): boolean =>
        hold.prop === "ball" &&
        nclose(hold.start * paired.phases.end, pairedContact, 1e-10) &&
        hold.caught?.launch === launch &&
        hold.caught.reception === "palms" &&
        hold.caught.matches(frame(release + intercept)),
    ),
  );
}

function handSegment(
  segment: IAutoMovieMotionHumanColliders.ISegment,
  side: AutoMovieHumanSide,
): boolean {
  return (
    segment.bone.startsWith(side) &&
    (segment.bone === `${side}Hand` ||
      /Thumb|Index|Middle|Ring|Little/.test(segment.bone))
  );
}
