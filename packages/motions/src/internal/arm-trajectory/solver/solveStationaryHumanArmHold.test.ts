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
import { planHumanArmTrajectory } from "./planHumanArmTrajectory";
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
  function fixture(middle: ISite, pace: number, fixed: ISite = site, middleBase = base) {
    const problem: IProblem = {
      body,
      times,
      bases: times.map((t) => t === 1.5 ? middleBase : base),
      arms: [{
        side: "right",
        rest,
        sites: times.map((t) => t < 1 || t > 2 ? undefined : t === 1.5 ? middle : { ...fixed }),
      }],
      ratio: (t) => Math.min(t, 1, 3 - t),
    };
    return prepareAdmittedHumanArmTrajectory(
      problem,
      [times.map((t) => t < 1 || t > 2 ? undefined : t === 1 || t === 2 ? rest : raised)],
      1,
      () => pace,
    );
  }
  const laid = fixture(site, 1);
  const source = laid.read;
  assert.equal(source.evaluation?.placement.term, "site");
  const cold = planHumanArmTrajectory(() => source.problem, times, laid, undefined, true, { flip: false });
  assert.ok(cold.success);
  const warm = planHumanArmTrajectory(() => source.problem, times, laid, () => cold.value.state, true, { flip: false });
  assert.ok(warm.success);
  assert.deepEqual(warm.value.state, cold.value.state);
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
  assert.equal(solveStationaryHumanArmHold(fixture(moved, 1).read), undefined);
  const moving = arm.base({ x: 0.001, y: 0, z: 0 });
  assert.equal(solveStationaryHumanArmHold(fixture(site, 1, site, moving).read), undefined);
  const turned = { ...site, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  assert.equal(solveStationaryHumanArmHold(fixture(turned, 1).read), undefined);
  for (const property of [{ transportContact: true }, { touch: true }, { skinDistance: 0 }] as const) {
    const material = { ...site, ...property };
    assert.equal(solveStationaryHumanArmHold(fixture(material, 1, material).read), undefined);
  }
  const slow = fixture(site, 0.01).read;
  assert.equal(slow.evaluate(result.state.x.map((rows) => [...rows])).worst.term, "speed");
  assert.equal(solveStationaryHumanArmHold(slow), undefined);
});
