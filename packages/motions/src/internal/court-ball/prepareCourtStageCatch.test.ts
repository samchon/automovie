import {
  AutoMovieArchetypeFrame,
  AutoMovieArchetypeSphericalBall,
} from "@automovie/archetypes";
import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedHold,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropLaunch,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanHandFrame } from "../../index";
import type { AutoMovieMotionHumanCourt } from "../../templates/activity/sport/AutoMovieMotionHumanCourt";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { preparedMotion } from "../test/motions/preparedMotion";
import { requireArchetypeFixture } from "../test/requireArchetypeFixture";
import { CATCH_ACCEPTS } from "./prepare-court-stage-catch/CATCH_ACCEPTS";
import { CATCH_INTERRUPTS } from "./prepare-court-stage-catch/CATCH_INTERRUPTS";
import { prepareCourtStageCatch } from "./prepareCourtStageCatch";

/** The film second the falling tennis ball reaches the receiver's right palm. */
const CONTACT: number = 4.6;

/**
 * A receiver entering at film second 3.8 catches, in the right hand, a tennis
 * ball an earlier playing released at 4.25 to fall into that palm at 4.6.
 */
async function catchContext(
  offset: number,
): Promise<IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCourt.IStageCatch>> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const params: AutoMovieMotionHumanCourt.IStageCatch = {
    partner: "pass",
    ball: "ball",
    hand: "right",
    intercept: 0.35,
  };
  const initial: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCourt.IStageCatch> =
    motionActionContext(body, params, { offset });
  const hand: ReturnType<ReturnType<typeof AutoMovieMotionHumanHandFrame.prepareOfPose>> =
    AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "grip", "flat")(initial.entry.pose);
  const palm: ReturnType<ReturnType<typeof AutoMovieMotionHumanHandFrame.prepareOfPose>> =
    AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "palm", "flat")(initial.entry.pose);
  const ball: NonNullable<
    Extract<ReturnType<typeof AutoMovieArchetypeSphericalBall.create>, { success: true }>["value"]
  > = requireArchetypeFixture(AutoMovieArchetypeSphericalBall.create({
      id: params.ball,
      kind: "tennis",
    }));
  const shapes: ReturnType<typeof ball.shapes> = ball.shapes();
  const [shape]: ReturnType<typeof ball.shapes> = shapes;
  const site: (typeof ball.affordances)[number] | undefined =
    ball.affordances.find(({ id }: (typeof ball.affordances)[number]): boolean => id === "grip");
  if (shape?.kind !== "sphere" || site === undefined)
    throw new Error("Expected a tennis sphere with a grip site");
  const centre: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
    AutoMovieCoreVector3.add(palm.point, { x: 0, y: 0.12, z: 0.06 }),
    hand.normal,
    shape.radius,
  );
  const grip: IAutoMovieTransform = AutoMovieArchetypeFrame.facing(
    centre,
    AutoMovieCoreVector3.scale(hand.normal, -1),
    hand.forward,
  );
  const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.normalize(
    AutoMovieCoreQuaternion.multiply(
      grip.rotation,
      AutoMovieCoreQuaternion.inverse(site.frame.rotation),
    ),
  );
  const origin: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    centre,
    AutoMovieCoreQuaternion.rotateVector(rotation, shape.transform.position),
  );
  const gravity: number = 9.80665;
  const speed: number = 0.3;
  const frame: (second: number) => IAutoMovieRigidTransform = (second: number): IAutoMovieRigidTransform => {
    const elapsed: number = second - CONTACT;
    return {
      position: {
        ...origin,
        y: origin.y - gravity * elapsed ** 2 / 2,
        z: origin.z - speed * elapsed,
      },
      rotation,
    };
  };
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
    launchAt: (t: number): IAutoMovieMotionPropLaunch | undefined => t < 4.25 ? undefined : launch,
    flightApproach: (t: number, before: number): ReturnType<NonNullable<IAutoMovieMotionHumanPropReader["flightApproach"]>> => ({
      success: true,
      value: before < 4.25
        ? undefined
        : { launch, frame: frame(t), before: frame(before), sample: frame },
    }),
  };
  const source: IAutoMovieMotionHumanPrepared = {
    ...preparedMotion.part({ launches: [launch] }),
    end: 0.3,
    interrupts: {},
  };
  return {
    ...initial,
    action: (): ReturnType<IAutoMovieMotionHumanActionContext["action"]> => ({
      success: true,
      value: {
        subject: "passer",
        name: "throwObject",
        family: "throwObject",
        params: {},
        motion: source,
        offset: 4,
        entryTime: 4,
        end: 4.3,
      },
    }),
    prop: (): IAutoMovieMotionHumanPropReader => reader,
  };
}

test("a caught ball publishes the catch family, cuts and decisive contact", async (): Promise<void> => {
  const caught: ReturnType<typeof prepareCourtStageCatch> = prepareCourtStageCatch(await catchContext(3.8));
  assert.ok(caught.success);
  assert.equal(caught.value.family, "catchObject");
  assert.equal(caught.value.decisive, "contact");
  assert.equal(caught.value.accepts, CATCH_ACCEPTS);
  assert.equal(caught.value.interrupts, CATCH_INTERRUPTS);
  assert.ok(caught.value.overlay !== true);
  assert.deepEqual(caught.value.holds.map(({ side }: IAutoMovieMotionHumanPreparedHold): IAutoMovieMotionHumanPreparedHold["side"] => side), ["right"]);
});

test("a catch without time to prepare composes nothing", async (): Promise<void> => {
  const late: ReturnType<typeof prepareCourtStageCatch> = prepareCourtStageCatch(await catchContext(4.51));
  assert.ok(!late.success);
  assert.equal(late.value, null);
  assert.deepEqual([late.errors[0]?.kind, late.errors[0]?.path], ["parameter", "intercept"]);
});
