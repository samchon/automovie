import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionProfileMinimumJerk,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanGrip } from "@automovie/motions";
import assert from "node:assert/strict";

import { prepareReadPreparedScalar } from "../internal/prepared-track-sampling/prepareReadPreparedScalar";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { GripDriveFixture } from "../../../../tooling/test-runner/src/support/motions/authoring/internal/GripDriveFixture";
import { GripGeometryFixture } from "../../../../tooling/test-runner/src/support/motions/authoring/internal/GripGeometryFixture";

/**
 * Drive a fixed hinge to a fractional upper stop from a partly open state.
 *
 * Scenarios:
 *
 * 1. The admitted displacement from 0.03 to 0.30 degrees fits and holds
 *    at the exact hinge stop throughout its release.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the entered angle, mechanical stop and replay requirement.
 * @evidence contracts/development/testing.md#behavioral-verification Poses the handle at the final angle through Grip.drive on a fixed joint with strict travel admission.
 * @evidence contracts/development/testing.md#independent-expectations Reads the emitted drive at the stroke end and after release and compares it with the fixture's absolute limit.
 */
export async function test_motions_authoring_grip_fixed_hinge_upper_stop(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const entered = motionActionContext(body, {});
  const shoulder: IAutoMovieVector3 = body.poseResolution.resolveMap(
    entered.entry.pose,
  )[
    AutoMovieEngineBoneIndex.rightUpperArm
  ]!.worldPosition;
  const base: number = 0.03;
  const limit: number = 0.30;
  const prop: IAutoMovieMotionHumanProp = GripDriveFixture.cupboard(
    shoulder.x,
    true,
    limit,
  );
  const context: IAutoMovieMotionHumanActionContext = GripDriveFixture.withReader(
    entered,
    prop,
    (): number => base,
  );
  const phases = GripGeometryFixture.phasesOf(context);
  const profile: IAutoMovieMotionProfileMinimumJerk = {
    type: "minimum-jerk",
    from: 0,
    to: 0.27,
    start: phases.time("contact"),
    end: phases.time("release"),
  };
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanGrip.drive(
    context,
    {
      phases,
      target: { type: "site", entity: prop.subject, site: "handle" },
      effector: { type: "hand", side: "right", surface: "grip" },
      mechanism: { type: "swing", angle: 1 },
      time: "contact",
      holdEnd: "release",
      end: "end",
      profile,
    },
  );
  const travel = prepareReadPreparedScalar(part.drives[0]!.travel);
  assert(nclose(travel(profile.end), limit, 0));
  assert(nclose(travel(phases.end), limit, 0));
}
