import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionGround,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStep,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanStep } from "@automovie/motions";
import { strict as assert } from "node:assert";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { stepLocomoteGroundChecks } from "../../../../tooling/test-runner/src/support/motions/stepLocomoteGroundChecks";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Hold displayed sole points on a grade through the native walk's rockers.
 *
 * Scenarios:
 *
 * 1. A walk enters on a level apron and crosses a ten-degree ramp. Its
 *    declared heel and toe plants hold, and both flat soles finish on the
 *    grade. Measure and placement share the landings' clock and terrain is
 *    never queried while sampling the prepared tracks.
 * 2. A terrain callback returning level ground preserves the ordinary walk.
 * 3. Ground friction below the grade's tangent refuses the footprint.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the inclined plants, level equivalence and slipping boundary.
 * @evidence contracts/development/testing.md#behavioral-verification Measures the route and reads the displayed bones of its prepared placement.
 * @evidence contracts/development/testing.md#independent-expectations The analytic height and surface normal independently locate the planted sole points.
 */
export async function test_motions_authoring_step_locomote_ground(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const route: IAutoMovieMotionHumanStep.IMeasureLocomote = {
    mode: "walk",
    speed: 0.85,
    path: [{ x: 0, y: 0, z: 1.5 }],
  };
  const ramp: number = 0.25;
  const angle: number = (10 * Math.PI) / 180;
  const slope: number = Math.tan(angle);
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const normal: IAutoMovieVector3 = {
    x: 0,
    y: Math.cos(angle),
    z: -Math.sin(angle),
  };
  const height = (z: number): number => Math.max(0, z - ramp) * slope;
  let reads: number = 0;
  const ground: IAutoMovieMotionGround = {
    height(_x, z) {
      ++reads;
      return height(z);
    },
    sample(_x, z) {
      ++reads;
      return { height: height(z), normal: z <= ramp ? up : normal };
    },
  };
  const request: IAutoMovieMotionHumanStep.IMeasureLocomote = {
    ...route,
    ground,
  };
  const measured: IAutoMovieMotionHumanStep.ILocomoteMeasure =
    AutoMovieMotionHumanStep.measureLocomote(context, request);
  assert.ok(measured.success, measured.success ? undefined : measured.reason);
  const planned: IAutoMovieMotionHumanStep.IPreparedLocomotion =
    AutoMovieMotionHumanStep.prepareLocomote(context, request);
  assert.ok(nclose(planned.end, measured.duration));
  const slopeMotion: IAutoMovieMotionHumanPrepared = stepLocomoteGroundChecks.place(
    context,
    planned,
  );
  const afterPreparation: number = reads;
  const sloped: (t: number) => IAutoMovieResolvedBones = stepLocomoteGroundChecks.prepareBones(
    context,
    slopeMotion,
  );
  for (const footfall of measured.footfalls) {
    assert.ok(nclose(footfall.point.y, height(footfall.point.z)));
    assert.ok(slopeMotion.events.some(({ name, time }) =>
      name.startsWith(`${footfall.side}HeelStrike`) && nclose(time, footfall.time),
    ));
  }
  const end: IAutoMovieResolvedBones = sloped(slopeMotion.end);
  for (const side of ["left", "right"] as const) {
    const foot = end[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
    assert.ok(
      vclose(
        AutoMovieEngineQuaternion.rotateVector(foot.worldRotation, up),
        normal,
        1e-3,
      ),
    );
  }
  stepLocomoteGroundChecks.assertPlantedFeet(body, slopeMotion, sloped, height);
  assert.equal(reads, afterPreparation);

  stepLocomoteGroundChecks.assertLevelEquivalent(context, route);
  const slick: IAutoMovieMotionHumanStep.ILocomoteMeasure =
    AutoMovieMotionHumanStep.measureLocomote(context, {
      ...route,
      ground: { ...ground, friction: () => slope / 2 },
    });
  assert.ok(
    !slick.success && slick.kind === "affordance" && slick.axis === "ground",
  );
}
