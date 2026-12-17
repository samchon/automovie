import assert from "node:assert/strict";
import { test } from "vitest";

import { armPlannerAuthored } from "../../test/motions/armPlanner/armPlannerAuthored";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { HUMAN_ARM_COORDINATE_ACCELERATIONS } from "../timing/HUMAN_ARM_COORDINATE_ACCELERATIONS";
import { prepareHumanArmKnotRates } from "../timing/prepareHumanArmKnotRates";
import { prepareHumanArmTrajectoryPlayback } from "../timing/prepareHumanArmTrajectoryPlayback";
import { projectHumanArmSwingTangents } from "./projectHumanArmSwingTangents";

test("the displayed shoulder turns at its native limit without a velocity jump", async () => {
  const body = await humanFixtureBody("m-average");
  // Three stations of a shrug. The middle swing is just inside the
  // skeleton's range, well within the planning disc of radius 100.
  const rows = [
    [65.68, -1.922],
    [67.43739, -2.3927],
    [67.08929, -2.40287],
  ].map((xy) => [...xy, 3.56, 66, 0, -90, 28, -3, 0]);
  const times = [0, 0.14, 0.28];
  for (const side of ["right", "left"] as const) {
    const { setup, encode } = armPlannerAuthored(body, side);
    const rates = prepareHumanArmKnotRates(times)([rows]);
    projectHumanArmSwingTangents(
      { n: times.length, setups: [setup], bounds: [[null, null]] }, [rows], rates,
    );
    const play = prepareHumanArmTrajectoryPlayback([setup], times, [rows], 0, rates);
    const dt = times.at(-1)! / 1024;
    let before = encode(play(0));
    let current = encode(play(dt));
    for (let k = 2; k <= 1024; ++k) {
      // Re-encoding applies the same skeletal clamp as forward kinematics.
      const next = encode(play(k * dt));
      for (const axis of [0, 1]) {
        const change = next[axis]! - 2 * current[axis]! + before[axis]!;
        assert.ok(Math.abs(change) <= dt * dt * HUMAN_ARM_COORDINATE_ACCELERATIONS[axis]!);
        if (k === 512) assert.ok(Math.abs(next[axis]! - rows[1]![axis]!) < 1e-9);
      }
      before = current;
      current = next;
    }
  }
});
