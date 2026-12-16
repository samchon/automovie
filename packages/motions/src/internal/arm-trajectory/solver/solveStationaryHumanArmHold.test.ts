import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieMotionHumanArmClearance } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { armPlannerAuthored } from "../../test/motions/armPlanner/armPlannerAuthored";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import type { ISite } from "../human-arm-trajectory-model/ISite";
import type { IProblem } from "../human-arm-trajectory/IProblem";
import { prepareBoundedHumanArmKnotRates } from "../timing/prepareBoundedHumanArmKnotRates";
import { prepareHumanArmContinuousDuration } from "../timing/prepareHumanArmContinuousDuration";
import { prepareAdmittedHumanArmTrajectory } from "./prepareAdmittedHumanArmTrajectory";
import { solveStationaryHumanArmHold } from "./solveStationaryHumanArmHold";

/** A bad entry and exit must not carry two elbow branches into a rigid hold. */
test("joins one wrist pose at rest and preserves moving targets and pace limits", async () => {
  const body = await humanFixtureBody("m-average");
  const arm = armPlannerAuthored(body, "right");
  const base = arm.base();
  const rest: IAutoMovieMotionHumanArmClearance.IArm = {
    upper: [10, 25, 0], lower: [70, 0, -20], hand: [0, 0, 0],
  };
  const raised: IAutoMovieMotionHumanArmClearance.IArm = { ...rest, lower: [96, 0, -20] };
  const site: ISite = armPlannerAuthored.wristSite(arm, base, raised);
  const times = Array.from({ length: 25 }, (_, k) => k / 8);
  function fixture(middle: ISite, pace: number) {
    const problem: IProblem = {
      body,
      times,
      bases: times.map(() => base),
      arms: [{
        side: "right",
        rest,
        sites: times.map((t) => t < 1 || t > 2 ? undefined : t === 1.5 ? middle : { ...site }),
      }],
      ratio: (t) => Math.min(t, 1, 3 - t),
    };
    return prepareAdmittedHumanArmTrajectory(
      problem,
      [times.map((t) => t < 1 || t > 2 ? undefined : t === 1 || t === 2 ? rest : raised)],
      1,
      () => pace,
    ).read;
  }
  const source = fixture(site, 1);
  assert.ok(source.evaluate(source.x).placement.value > 0);
  const result = solveStationaryHumanArmHold(source);
  assert.ok(result);
  const place = arm.place(base);
  const play = result.trajectories[0]!;
  for (const t of [2, 1, 1.125, 1.99, 1.25, 2, 1.01]) {
    const held = place(arm.encode(play(t)));
    assert.ok(AutoMovieCoreVector3.distance(held.wrist, site.point) < 1e-9);
  }
  const rates = prepareBoundedHumanArmKnotRates(source.context)(result.state.x);
  for (const k of [0, 8, 16, 24]) {
    assert.ok(rates.velocities[0]![k]!.every((v) => v === 0));
    assert.ok(rates.accelerations[0]![k]!.every((a) => a === 0));
  }
  assert.ok(prepareHumanArmContinuousDuration(source.context)(result.state.x) <= 3);
  // Even a sub-disc excursion is an authored move, not a stationary target.
  const moved = { ...site, point: { ...site.point, x: site.point.x + site.disc / 2 } };
  assert.equal(solveStationaryHumanArmHold(fixture(moved, 1)), undefined);
  assert.equal(solveStationaryHumanArmHold(fixture(site, 0.01)), undefined);
});
