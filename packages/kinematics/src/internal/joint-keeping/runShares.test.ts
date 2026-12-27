import type { IAutoMovieRig, IAutoMovieRigComfort, IAutoMovieStagingCourseRate } from "@automovie/interface";
import { describe, test } from "vitest";

import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { createReachRig } from "../test/trial/createReachRig";
import { nearAll } from "../test/trial/nearAll";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";

/** Degrees per second that decide nothing here. */
const SLACK: number = 1e-6;

/** The rates at the begin of two hinges that share one, each with its comfort. */
const ratesOf = (rate: IAutoMovieStagingCourseRate["rate"], comforts: readonly (IAutoMovieRigComfort | null)[], most: number = 170): readonly number[] => {
  const rig: IAutoMovieRig = createReachRig("arm", ["y", "y"], 1, 0);
  const shared: IAutoMovieRig = {
    ...rig,
    joints: rig.joints!.map((joint, index) => (joint.motion.type !== "axes" ? joint : {
      ...joint,
      motion: {
        ...joint.motion,
        axes: joint.motion.axes.map((axis) => ({ ...axis, ...(index === 0 ? { range: { least: -most, most } } : {}), ...(comforts[index] ? { comfort: comforts[index]! } : {}) })),
      },
    })),
    shares: [{ id: "both", parts: [{ coordinate: { of: "h0" } }, { coordinate: { of: "h1" } }] }],
  };
  const drive = createDrive([{
    type: "path", id: "runs", during: spanOf(atMoment("begin"), atMoment("end")), pace: { type: "even", ramp: 0 },
    course: { type: "rate", coordinate: { body: "arm", of: "both" }, rate },
  }]);
  return withTimed({ ...drive, bodies: [...drive.bodies, placeBody("arm", shared, {}, true)] }, ({ rates }) => rates.map((one) => one.rate.coefficients[0]!));
};
const square = (below: number, above: number): IAutoMovieRigComfort => ({ type: "square", below, above });

describe("A rate that several coordinates share without stated parts", (): void => {
  test("without comfort the parts are equal", (): void => {
    nearAll(ratesOf(20, [null, null]), [10, 10], SLACK, "degrees a second");
  });

  test("the least sum of the costs divides it, by the side to which the run leads", (): void => {
    // With costs a and b for each squared radian the parts are as b to a.
    nearAll(ratesOf(20, [square(1, 1), square(1, 3)]), [15, 5], SLACK, "forward");
    nearAll(ratesOf(-20, [square(1, 1), square(1, 3)]), [-10, -10], SLACK, "backward");
  });

  test("a reversal reaches its farthest place between the two keys", (): void => {
    for (const sign of [-1, 1]) {
      // The integral of 40 - 20t reaches 40 at 2 s and returns to 0 at 4 s.
      const keys = [
        { at: atMoment("begin"), value: sign * 40, rate: -sign * 20 },
        { at: atMoment("end"), value: -sign * 40, rate: -sign * 20 },
      ];
      nearAll(ratesOf({ keys }, [null, null], 10), [sign * 10, sign * 30], SLACK, "interior turn");
    }
  });

  test("what the range of one cannot take is run by the other", (): void => {
    // The whole way is 80 degrees in 4 seconds, and the first hinge can take 20 of them.
    nearAll(ratesOf(20, [square(1, 1), square(1, 1)], 20), [5, 15], SLACK, "a hinge that ends early");
  });
});
