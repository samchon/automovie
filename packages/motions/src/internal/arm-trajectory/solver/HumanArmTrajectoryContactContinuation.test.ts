import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import { AutoMovieCoreRomTolerance } from "@automovie/core";
import type { IAutoMovieQuaternion } from "@automovie/interface";
import { HumanArmTrajectoryContactContinuation } from "./HumanArmTrajectoryContactContinuation";
import { prepareAdmittedHumanArmTrajectory } from "./prepareAdmittedHumanArmTrajectory";
import type { IAdmittedHumanArmTrajectory } from "./IAdmittedHumanArmTrajectory";
import { syntheticArmPath } from "../../test/motions/armPlanner/syntheticArmPath";

/**
 * Repairing a carry endpoint keeps the hand's requested attitude at earlier
 * holds. Three waypoints hold a grip in place, and a fourth carries it to a
 * reachable wrist site farther along the bend of the elbow.
 *
 * Scenarios:
 *
 * 1. Leaving the hand at the original grip misses the carry endpoint.
 * 2. Continuation reaches the endpoint and keeps the attitude of the earlier
 *    holds within the arm's rotation tolerance.
 */
describe("HumanArmTrajectoryContactContinuation", () => {
  test.each([
    { clock: "uniform", times: [0, 1, 2, 3, 4] },
    { clock: "nonuniform", times: [0, 1, 2.25, 4, 5.5] },
  ])("reaches the carry endpoint and keeps earlier attitudes on a $clock clock", ({ times }) => {
    const fixture = syntheticArmPath(times);
    const arm = fixture.problem.arms[0]!;
    const { rest } = arm;
    const grip = fixture.site(rest);
    const carry = fixture.site({ ...rest, lower: [100, 0, -25] });
    const held = [1, 2, 3, 4];
    const last = held.at(-1)!;
    const paceReads: number[] = [];
    const laid = prepareAdmittedHumanArmTrajectory(
      {
        ...fixture.problem,
        arms: [{ ...arm, sites: [undefined, grip, grip, grip, carry] }],
      },
      [[undefined, rest, rest, rest, rest]],
      1,
      (time: number): number => {
        paceReads.push(time);
        return 2;
      },
    );
    assert.deepStrictEqual([laid.admitted, laid.refused], [false, "site"], "the laid trajectory is refused at a site");
  
    function miss(trajectory: IAdmittedHumanArmTrajectory): number {
      const wrist = fixture.frame(trajectory.read.x[0]![last]!).wrist;
      return Math.hypot(
        wrist.x - carry.point.x,
        wrist.y - carry.point.y,
        wrist.z - carry.point.z,
      );
    }
    assert.ok(miss(laid) > 0.02, "the original wrist misses by more than 20 mm");
  
    paceReads.length = 0;
    const repaired = HumanArmTrajectoryContactContinuation(held, laid);
    assert.ok(repaired.admitted, "the repaired trajectory is admitted");
    assert.ok(miss(repaired) <= carry.disc, "the terminal wrist reaches the 1 mm site");
    // Every held step retains its original midpoint even when continuation
    // runs backwards and joins the admitted trajectory early.
    for (const k of held.slice(1))
      assert.ok(paceReads.some((time: number): boolean =>
        nclose(time, (times[k - 1]! + times[k]!) / 2),
      ));
  
    const requested = grip.rotation!;
    function turned(rotation: IAutoMovieQuaternion): number {
      const dot =
        rotation.w * requested.w +
        rotation.x * requested.x +
        rotation.y * requested.y +
        rotation.z * requested.z;
      return (360 * Math.acos(Math.min(1, Math.abs(dot)))) / Math.PI;
    }
    assert.ok(held.slice(0, -1).every((k) => {
        const before = fixture.frame(laid.read.x[0]![k]!).hand;
        const after = fixture.frame(repaired.read.x[0]![k]!).hand;
        return turned(after) <= turned(before) + AutoMovieCoreRomTolerance;
      }), "continuation keeps each earlier grip's attitude");
  });
});
