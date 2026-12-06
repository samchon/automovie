import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";

/**
 * A one-ball pass meets its receiving palm at the planned catch.
 *
 * Scenarios:
 *
 * 1. The sphere follows its launch parabola to a point one radius from the
 *    displayed palm, and the grip changes hands without overlapping.
 */
export async function test_motions_authoring_custody_juggle_catch(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const initial = motionActionContext(body, {});
  const launchPalm = AutoMovieMotionHumanHandFrame.prepareOfPose(
    body, "right", "palm",
  )(initial.entry.pose);
  const radius: number = 0.025;
  const rotation = AutoMovieEngineQuaternion.identity();
  const prop: IAutoMovieMotionHumanProp = {
    subject: "ball",
    points: {},
    frame: {
      position: AutoMovieEngineVector3.add(
        launchPalm.point,
        AutoMovieEngineVector3.scale(launchPalm.normal, radius),
      ),
      rotation,
    },
    shapes: [
      {
        id: "ball",
        kind: "sphere",
        material: "rubber",
        radius,
        transform: { position: { x: 0, y: 0, z: 0 }, rotation },
      },
    ],
  };
  const context = motionActionContext(
    body,
    {},
    {
      props: [prop],
      holds: { right: prop.subject },
    },
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "prepare", length: 1.5, fixed: true },
      { name: "pass", length: 1.2, fixed: true },
    ],
  });
  const part = AutoMovieMotionHumanCustody.juggle(context, {
    phases,
    props: [prop.subject],
    pattern: "1",
    height: 0.9,
    throws: 1,
    start: "pass",
  });
  const launch = part.launches[0]!;
  const catchTime = part.events.find(({ name }) => name === "catch1")!.time;
  const duration: number = catchTime - launch.time;
  const target = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.add(
      launch.point,
      AutoMovieEngineVector3.scale(launch.velocity, duration),
    ),
    { x: 0, y: -0.5 * AutoMovieEngineGravity.STANDARD * duration ** 2, z: 0 },
  );
  const plan = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [part],
  });
  const posture = AutoMovieMotionHumanEvaluator.prepareRead(body, plan)(
    catchTime,
    [],
    undefined,
    context.entry.posture,
  );
  const palm = AutoMovieMotionHumanHandFrame.prepareOfPose(body, "left", "palm")(
    AutoMovieMotionHumanPosture.prepareDisplay(body)(posture),
  );
  assert.ok(AutoMovieEngineVector3.distance(
    target,
    AutoMovieEngineVector3.add(palm.point, AutoMovieEngineVector3.scale(palm.normal, radius)),
  ) <= AutoMovieEngineFilmTolerance.SITE);
  assert.equal(part.holds[0]?.side, "left");
  assert.ok(part.contacts[0]!.end < part.contacts[1]!.start);
}
