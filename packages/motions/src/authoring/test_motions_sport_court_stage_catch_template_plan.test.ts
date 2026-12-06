import {
  AutoMovieArchetypeFrame,
  AutoMovieArchetypeSphericalBall,
} from "@automovie/archetypes";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropLaunch,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanCourt as Court,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";

/**
 * Prepare a one-hand court catch on the earlier launch's film clock.
 *
 * Scenarios:
 * 1. A tennis ball released at film second 4.25 reaches the right hand at
 *    4.60, after the source playing ends, and the capture keeps that launch.
 * 2. The preparation cue precedes the contact by 0.1 s. Both feet stay put
 *    and the standing cut opens when the hand finishes taking its momentum.
 * 3. A positive intercept without 0.1 s to prepare is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the two clocks, the source identity and the anticipation boundary.
 * @evidence contracts/development/testing.md#behavioral-verification Plans one public court catch from a staged flight with a stock one-hand grip and reads its phases, cuts and custody.
 * @evidence contracts/development/testing.md#independent-expectations Film-time addition fixes the contact independently of the receiver's offset. The flight's displayed frame and source launch identity are supplied by the fixture, then checked against the plan's capture.
 */
export async function test_motions_sport_court_stage_catch_template_plan(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const params: Court.IStageCatch = {
    partner: "pass",
    ball: "ball",
    hand: "right",
    intercept: 0.35,
  };
  const receiverOffset: number = 3.8;
  const filmContact: number = 4.6;
  const initial = motionActionContext(body, params, { offset: receiverOffset });
  const hand = AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "grip", "flat")(
    initial.entry.pose,
  );
  const palm = AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "palm", "flat")(
    initial.entry.pose,
  );
  const ball = AutoMovieArchetypeSphericalBall.create({
    id: params.ball,
    kind: "tennis",
  });
  const shapes = ball.shapes();
  const [shape] = shapes;
  const site = ball.affordances.find(({ id }) => id === "grip");
  if (shape?.kind !== "sphere" || site === undefined)
    throw new Error("Expected a tennis sphere with a grip site");
  const centre = AutoMovieEngineVector3.addScaled(
    AutoMovieEngineVector3.add(palm.point, { x: 0, y: 0.12, z: 0.06 }),
    hand.normal,
    shape.radius,
  );
  const grip = AutoMovieArchetypeFrame.facing(
    centre,
    AutoMovieEngineVector3.scale(hand.normal, -1),
    hand.forward,
  );
  const rotation = AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(
      grip.rotation,
      AutoMovieEngineQuaternion.inverse(site.frame.rotation),
    ),
  );
  const originOffset = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    shape.transform.position,
  );
  const origin = AutoMovieEngineVector3.subtract(centre, originOffset);
  const gravity: number = 9.80665;
  const speed: number = 0.3;
  function frame(filmSecond: number): IAutoMovieRigidTransform {
    const elapsed: number = filmSecond - filmContact;
    return {
      position: {
        ...origin,
        y: origin.y - gravity * elapsed ** 2 / 2,
        z: origin.z - speed * elapsed,
      },
      rotation,
    };
  }
  const launch: IAutoMovieMotionPropLaunch = {
    prop: params.ball,
    time: 0.25,
    point: frame(4.25).position,
    velocity: { x: 0, y: gravity * 0.35, z: -speed },
    rotation,
    sphere: { radius: shape.radius, centre: shape.transform.position },
  };
  const reader: IAutoMovieMotionHumanPropReader = {
    prop: {
      subject: params.ball,
      frame: frame(4.25),
      points: {},
      affordances: ball.affordances,
      shapes,
      body: ball.body,
    },
    frame,
    launchAt: (t: number) => t < 4.25 ? undefined : launch,
    flightApproach: (t: number, before: number) =>
      before < 4.25
        ? undefined
        : { launch, frame: frame(t), before: frame(before), sample: frame },
  };
  const source: IAutoMovieMotionHumanPrepared = {
    ...preparedMotion.part({ launches: [launch] }),
    end: 0.3,
    interrupts: {},
  };
  const context: IAutoMovieMotionHumanActionContext<Court.IStageCatch> = {
    ...initial,
    action: (anchor: string) => {
      TestValidator.equals("named release", anchor, params.partner);
      return {
        subject: "passer",
        name: "throwObject",
        family: "throwObject",
        params: {},
        motion: source,
        offset: 4,
        entryTime: 4,
        end: 4.3,
      };
    },
    prop: (subject: string) => {
      TestValidator.equals("named ball", subject, params.ball);
      return reader;
    },
  };
  const plan: IAutoMovieMotionHumanPrepared = Court.stageCatch(context);
  TestValidator.equals("contact is decisive", plan.decisive, "contact");
  for (const [name, at] of [
    ["prepare", 0.7],
    ["contact", 0.8],
    ["caught", 0.8],
  ] as const) {
    const event = plan.events.find((candidate) => candidate.name === name);
    TestValidator.predicate(
      name,
      event !== undefined && nclose(event.time, at, 1e-9),
    );
  }
  TestValidator.predicate("catch end", nclose(plan.end, 1.95, 1e-9));
  const secured = plan.events.find(({ name }) => name === "secured");
  TestValidator.predicate(
    "the give follows contact",
    secured !== undefined && secured.time > 0.8 && secured.time < plan.end,
  );
  TestValidator.equals(
    "standing cut opens at secured",
    plan.interrupts.stand?.[0]?.window,
    { start: "secured", end: 1 },
  );
  for (const foot of ["leftFoot", "rightFoot"] as const)
    TestValidator.predicate(foot, plan.contacts.some(({ part, kind, start, end }) => part === foot && kind === "plant" && start === 0 && end === 1));
  TestValidator.equals(
    "the named hand receives the ball",
    plan.holds.map(({ side }) => side),
    ["right"],
  );
  const hold = plan.holds[0]!;
  TestValidator.predicate(
    "custody starts at the original launch's interception",
    nclose(hold.start * plan.end + receiverOffset, filmContact, 1e-9) && hold.caught?.launch === launch && hold.caught.matches(frame(filmContact)),
  );

  const late = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    Court.stageCatch({ ...context, offset: 4.51 }),
  );
  TestValidator.equals(
    "insufficient lead before contact",
    [late?.kind, late?.axis],
    ["parameter", "intercept"],
  );
}
