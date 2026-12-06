import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSupportTrajectoryFootHeading } from "./prepareSupportTrajectoryFootHeading";

test("turns each foot's heading with the whole body's yaw", async () => {
  const body = await humanFixtureBody("m-average");
  const at = (yaw: number): IAutoMovieMotionHumanPosture => ({ root: { x: 0, y: body.measure.hipHeight, z: 0 }, yaw, pitch: 0, roll: 0, joints: {}, limbs: {} });
  for (const side of ["left", "right"] as const) {
    const heading = prepareSupportTrajectoryFootHeading(body, side);
    const rest = heading(at(0));
    for (const yaw of [30, -60]) {
      const turn = heading(at(yaw)) - rest;
      assert.ok(Math.abs(turn - 360 * Math.round(turn / 360) - yaw) < 1e-6, `${side} ${yaw}`);
    }
  }
});
