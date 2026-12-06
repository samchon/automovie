import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFootPoint } from "../../dance-choreography/prepareHumanFootPoint";
import type { IKneelLiftedFoot } from "./IKneelLiftedFoot";
import { prepareKneelLiftedFoot } from "./prepareKneelLiftedFoot";

describe("prepareKneelLiftedFoot", () => {
  const ankle: IAutoMovieVector3 = { x: 0.1, y: 0.1, z: 0 };
  const forward: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  // A foot level and heading +Z, its knee bending toward +Z.
  const goal = (hip: IAutoMovieVector3): IAutoMovieHumanLimbGoal => ({
    point: ankle,
    bend: { x: hip.x, y: hip.y, z: hip.z + 0.3 },
    rotation: AutoMovieEngineQuaternion.identity(),
  });
  const distance = (a: IAutoMovieVector3, b: IAutoMovieVector3): number =>
    Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  // The shin's forward lean from the foot's up, degrees, for a hip straight
  // above the ankle at `d`: the two-link knee a along the line, h ahead of it.
  const lean = (body: IAutoMovieMotionHumanBody, d: number): number => {
    const { thigh, shank } = body.measure;
    const a: number = Math.min(thigh, (thigh * thigh - shank * shank + d * d) / (2 * d));
    return (Math.atan2(Math.sqrt(thigh * thigh - a * a), d - a) * 180) / Math.PI;
  };

  test("keeps a foot without a rotation, an unweighted turn or a shin within the unloaded range", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const lift = prepareKneelLiftedFoot(body, "left");
    const hip: IAutoMovieVector3 = { x: 0.1, y: 0.6, z: 0 };
    const bent: IAutoMovieHumanLimbGoal = goal(hip);
    const { rotation: _rotation, ...unturned } = bent;
    for (const [foot, weight] of [
      [unturned, 1],
      [bent, 0],
    ] as const) {
      const kept: IKneelLiftedFoot = lift(hip, foot, 10, weight, forward);
      assert.equal(kept.goal, foot);
      assert.equal(kept.toes, 10);
    }
    // A straight leg stands its shin upright, under the 17 degrees the
    // unloaded ankle keeps.
    const { thigh, shank } = body.measure;
    const straight: IAutoMovieVector3 = { x: 0.1, y: 0.1 + thigh + shank, z: 0 };
    const upright: IAutoMovieHumanLimbGoal = goal(straight);
    assert.equal(lift(straight, upright, 10, 1, forward).goal, upright);
  });

  test("turns the foot toes down about its toes' joint by the weighted excess, the toes extending", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const lift = prepareKneelLiftedFoot(body, "left");
    const hip: IAutoMovieVector3 = { x: 0.1, y: 0.6, z: 0 };
    const before: IAutoMovieHumanLimbGoal = goal(hip);
    // The excess over 20 degrees less a 3 degree margin, half of it turned.
    const turn: number = (lean(body, 0.5) - 17) * 0.5;
    assert.ok(turn > 0 && turn < 80);
    const after: IKneelLiftedFoot = lift(hip, before, 0, 0.5, forward);
    assert.ok(Math.abs(after.toes - turn) <= 1e-9, `${after.toes} vs ${turn}`);
    // The toes' joint stays where it lay.
    const mtp = (toes: number, foot: IAutoMovieHumanLimbGoal): IAutoMovieVector3 =>
      prepareHumanFootPoint(body, "left", "mtp")(toes)({ ankle: foot.point, rotation: foot.rotation! });
    assert.ok(distance(mtp(0, before), mtp(after.toes, after.goal)) <= 1e-12);
    // The foot's forward dips by the turn about the across axis.
    const ahead: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(after.goal.rotation!, forward);
    assert.ok(Math.abs(ahead.y + Math.sin((turn * Math.PI) / 180)) <= 1e-12);
    assert.ok(Math.abs(ahead.x) <= 1e-12);
  });

  test("turns about the toe tip once the toes are at their range", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const lift = prepareKneelLiftedFoot(body, "left");
    const hip: IAutoMovieVector3 = { x: 0.1, y: 0.6, z: 0 };
    const before: IAutoMovieHumanLimbGoal = goal(hip);
    // The toes' range of extension is 80 degrees.
    const after: IKneelLiftedFoot = lift(hip, before, 80, 0.5, forward);
    assert.equal(after.toes, 80);
    const tip = (foot: IAutoMovieHumanLimbGoal): IAutoMovieVector3 =>
      prepareHumanFootPoint(body, "left", "toe")(80)({ ankle: foot.point, rotation: foot.rotation! });
    assert.ok(distance(tip(before), tip(after.goal)) <= 1e-12);
    assert.ok(distance(before.point, after.goal.point) > 1e-3);
  });
});
