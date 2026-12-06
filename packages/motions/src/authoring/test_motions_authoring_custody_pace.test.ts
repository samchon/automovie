import {
  AutoMovieMotionHumanCustody,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";

/**
 * A loaded pace keeps the unloaded metabolic rate.
 *
 * Scenarios:
 *
 * 1. Zero load keeps the stated speed exactly.
 * 2. On level ground, adding half the performer's mass reduces a 2 m/s walk
 *    to the positive rate root. A very heavy load refuses on the load axis.
 */
export async function test_motions_authoring_custody_pace(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const speed: number = 2;
  assert.deepEqual(
    AutoMovieMotionHumanCustody.pace(context, { load: 0, speed }),
    {
      success: true,
      speed,
      share: 1,
    },
  );
  const packed = AutoMovieMotionHumanCustody.pace(context, {
    load: body.profile.mass / 2,
    speed,
  });
  assert.ok(packed.success);
  assert.ok(Math.abs(packed.speed - Math.sqrt(7 / 3)) < 1e-10);
  const overweight = AutoMovieMotionHumanCustody.pace(context, {
    load: 5 * body.profile.mass,
    speed,
  });
  assert.ok(!overweight.success && overweight.axis === "load");
}
