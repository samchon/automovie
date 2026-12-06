import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionProfileMinimumJerk,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { prepareReadPreparedScalar } from "../internal/prepared-track-sampling/prepareReadPreparedScalar";
import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { GripDriveFixture } from "../../../../tooling/test-runner/src/support/motions/authoring/internal/GripDriveFixture";
import { GripGeometryFixture } from "../../../../tooling/test-runner/src/support/motions/authoring/internal/GripGeometryFixture";

/**
 * Drive a fixed cupboard handle through a profiled swing from a partly open hinge.
 *
 * Scenarios:
 *
 * 1. Opening and closing strokes start after the grip closes and end before
 *    release. The prop and wrist replay the quintic and hold the final angle.
 * 2. Closing to the lower stop keeps the live hinge in range up to the stop.
 * 3. Strokes outside the hinge's range, one before contact, a damped stroke
 *    and the same handle on a portable prop are refused on their owning axes.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the joint's entering travel, contact clock, held angle and refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Calls Grip.drive on a stored body and displays its output against a fixed hinge that checks the range on every read.
 * @evidence contracts/development/testing.md#independent-expectations Computes the joint displacement and rate with the minimum-jerk polynomial and rotates the entering held wrist about the fixed hinge with planar trigonometry.
 */
export async function test_motions_authoring_grip_fixed_hinge_drive_profile(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const entered = motionActionContext(body, {}, { offset: 2 });
  const shoulder: IAutoMovieVector3 = body.poseResolution.resolveMap(
    entered.entry.pose,
  )[
    AutoMovieEngineBoneIndex.rightUpperArm
  ]!.worldPosition;
  const base: number = 4;
  const prop: IAutoMovieMotionHumanProp = GripDriveFixture.cupboard(
    shoulder.x,
    true,
  );
  const context: IAutoMovieMotionHumanActionContext = GripDriveFixture.withReader(
    entered,
    prop,
    (): number => base,
  );
  const phases = GripGeometryFixture.phasesOf(context);
  const held: number = phases.time("contact");
  const release: number = phases.time("release");
  const profile: IAutoMovieMotionProfileMinimumJerk = {
    type: "minimum-jerk",
    from: 0,
    to: 4,
    start: held + 0.1,
    end: release - 0.1,
  };
  const options = {
    phases,
    target: { type: "site", entity: prop.subject, site: "handle" },
    effector: { type: "hand", side: "right", surface: "grip" },
    mechanism: { type: "swing", angle: 1 },
    time: "contact",
    holdEnd: "release",
    end: "end",
    profile,
  } as const;
  const hinge: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    prop.frame.position,
    prop.affordances![0]!.frame.translation,
  );
  const span: number = profile.end - profile.start;
  const quarter: number = profile.start + span / 4;
  const midpoint: number = profile.start + span / 2;
  for (const to of [profile.to, -base]) {
    const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanGrip.drive(
      context,
      {
        ...options,
        profile: { ...profile, to },
      },
    );
    assert.equal(part.drives.length, 1);
    const drive: IAutoMovieMotionHumanPreparedPart["drives"][number] = part.drives[0]!;
    assert.equal(drive.articulation, "hinge");
    assert.equal(part.claims[0]!.site, options.target.site);
    assert.deepEqual(
      part.events.filter(({ name }) => name === "drive" || name === "driven"),
      [
        { name: "drive", time: held },
        { name: "driven", time: release },
      ],
    );
    assert(nclose(drive.travel.times[0]!, held, 0));
    assert(nclose(drive.travel.times.at(-1)!, release, 0));
    const travel: (t: number) => number = prepareReadPreparedScalar(
      drive.travel,
    );
    const displayed = GripGeometryFixture.displayed(
      GripDriveFixture.withReader(entered, prop, (film: number): number =>
        travel(film - entered.offset),
      ),
      part,
    );
    const wrist = (time: number): IAutoMovieVector3 =>
      displayed(time)[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
    const first: IAutoMovieVector3 = wrist(held);
    const arm: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      first,
      hinge,
    );
    const quarterTravel: number = to * (10 / 4 ** 3 - 15 / 4 ** 4 + 6 / 4 ** 5);
    for (const [time, degrees, tolerance] of [
      [held - 0.01, 0, 0],
      [held, 0, 0],
      [profile.start, 0, 0],
      [quarter, quarterTravel, 1e-9],
      [profile.end - 1e-6, to, 1e-9],
      [profile.end, to, 0],
      [release, to, 0],
      [phases.end, to, 0],
    ] as const) {
      assert(nclose(travel(time), base + degrees, tolerance));
      if (time < held || time > release) continue;
      const radians: number = (degrees * Math.PI) / 180;
      const expected: IAutoMovieVector3 = {
        x: hinge.x + arm.x * Math.cos(radians) + arm.z * Math.sin(radians),
        y: first.y,
        z: hinge.z + arm.z * Math.cos(radians) - arm.x * Math.sin(radians),
      };
      assert(
        AutoMovieEngineVector3.distance(wrist(time), expected) <= AutoMovieEngineFilmTolerance.SITE,
      );
    }
    const step: number = span * 1e-5;
    const rate = (time: number): number => (travel(time + step) - travel(time - step)) / (2 * step);
    assert(nclose(rate(profile.start), 0, 1e-6));
    assert(nclose(rate(midpoint), (15 / 8) * (to / span), 1e-6));
    assert(nclose(rate(profile.end), 0, 1e-6));
  }
  const overflow = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanGrip.drive(context, {
      ...options,
      profile: { ...profile, to: 18 },
    }),
  );
  assert.equal(overflow?.axis, "profile.to");
  assert.deepEqual(overflow?.feasible, {
    kind: "range",
    minimum: -4,
    maximum: 16,
    unit: "deg",
  });
  assert.equal(captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanGrip.drive(context, { ...options, profile: { ...profile, to: -base - 0.25 } }),
  )?.axis, "profile.to");
  assert.equal(captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanGrip.drive(context, { ...options, profile: { ...profile, start: held - 0.01 } }),
  )?.axis, "profile");
  assert.equal(captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanGrip.drive(context, {
      ...options, profile: { type: "damped", from: 0, to: profile.to, start: profile.start, frequency: 1 },
    }),
  )?.axis, "profile.type");
  assert.equal(captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanGrip.drive(GripDriveFixture.withReader(entered, GripDriveFixture.cupboard(shoulder.x, false), (): number => base), options),
  )?.axis, "target");
}
