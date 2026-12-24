import type { IAutoMovieRig, IAutoMovieStagingCourseRate, IAutoMovieStagingPace } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { createReachRig } from "../test/trial/createReachRig";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { TRIAL_LOCATION } from "../test/trial/TRIAL_LOCATION";
import { withTimed } from "../test/trial/withTimed";
import type { IAskedDuration } from "./IAskedDuration";
import type { IRateRun } from "./IRateRun";
import type { ITimed } from "./ITimed";
import { boundRateKeys } from "./boundRateKeys";
import { listRates } from "./listRates";

/** What an arm of two hinges asks for whose first one runs at a rate. */
const run = <Value>(
  rate: IAutoMovieStagingCourseRate["rate"],
  { acceleration, pace = { type: "even", ramp: 0.5 } }: { readonly acceleration?: number; readonly pace?: IAutoMovieStagingPace },
  work: (runs: readonly IRateRun[], asked: readonly IAskedDuration[], timed: ITimed) => Value,
): Value => {
  const rig: IAutoMovieRig = createReachRig("arm", ["y", "y"], 1, 0);
  const limited: IAutoMovieRig = {
    ...rig,
    joints: rig.joints!.map((joint) =>
      joint.motion.type !== "axes" || acceleration === undefined
        ? joint
        : { ...joint, motion: { ...joint.motion, axes: joint.motion.axes.map((axis) => ({ ...axis, acceleration })) } },
    ),
  };
  const drive = createDrive([{
    type: "path", id: "runs", location: TRIAL_LOCATION, during: spanOf(atMoment("begin"), atMoment("end")), pace,
    course: { type: "rate", coordinate: { body: "arm", of: "h0" }, rate },
  }]);
  return withTimed({ ...drive, bodies: [...drive.bodies, placeBody("arm", limited, {}, true)] }, (timed) => {
    const { passes, staging, schedule: { seconds } } = timed;
    const runs: readonly IRateRun[] = listRates(passes, staging, seconds);
    return work(runs, boundRateKeys(staging, seconds, runs), timed);
  });
};
const rises = { keys: [{ at: atMoment("begin"), value: 0 }, { at: atMoment("half"), value: 90 }, { at: atMoment("end"), value: 90 }] };

describe("A coordinate that runs at a rate", (): void => {
  test("it is listed with its time, its rate and the ramp of an even pace alone", (): void => {
    run(40, {}, ([one, ...others], _, { staging }) => {
      assert.ok(one !== undefined && others.length === 0);
      assert.deepEqual([staging.bodies[one.body]!.id, one.coordinate, one.interval, one.ramp], ["arm", 0, { start: 0, end: 4 }, 0.5]);
      assert.equal(one.rate.coefficients[0], 40);
    });
    run(40, { pace: { type: "eased" } }, ([one]) => assert.equal(one!.ramp, 0));
  });

  test("it asks for time between two keys whose rates differ by more than its joint can change", (): void => {
    // From 0 to 90 degrees a second in 2 s: 67.5 degrees per second squared in the middle.
    run(rises, { acceleration: 30 }, (_, asked, { schedule: { seconds } }) => {
      assert.equal(asked.length, 1);
      const { bound } = asked[0]!;
      near(bound.least, 4.5, 1e-9, "2.25 times the present seconds");
      assert.deepEqual([seconds[bound.from], seconds[bound.to]], [0, 2]);
      assert.deepEqual(bound.limit, { type: "limit", body: "arm", part: "h0", field: "acceleration", limit: { value: 30, unit: "deg/s2" } });
    });
  });

  test("an even rate, a slow change and a joint without a limit ask for nothing", (): void => {
    run(90, { acceleration: 1 }, (_, asked) => assert.deepEqual(asked, []));
    run(rises, { acceleration: 68 }, (_, asked) => assert.deepEqual(asked, []));
    run(rises, {}, (_, asked) => assert.deepEqual(asked, []));
  });
});
