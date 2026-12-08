import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieEnginePhysicalOneStepCaptureRegion as Region,
  AutoMovieEnginePhysicalPlanarPolygon as Polygon,
  AutoMovieEnginePhysicalPushRecovery as Recovery,
} from "../index";
import { PhysicalTolerance } from "../internal/test/engine/PhysicalTolerance";

describe("AutoMovieEnginePhysicalPushRecovery", (): void => {
  /**
   * The push recovery is IHMC 201903's (`PushRecoveryControlModule` l.137-301): a
   * fall out of double support swings the foot farther from the capture point;
   * the swing time shrinks by tenths until a capture region exists; the footstep
   * moves into the region once per recovery, never close to touchdown nor while
   * the error is small.
   *
   * Scenarios, feet 0.2 x 0.1 m centred at y = +-0.1 (y to the left), a 0.6 m
   * range, a 0.1 m foot width and omega 3.2 per second:
   *
   * 1. The capture point 0.3 m right with the plan at the origin swings the left
   *    foot, the right being closer; 0.3 m ahead, equidistant, swings the right,
   *    the left winning the tie.
   * 2. Inside the support, or outside within 0.05 m of the plan, nothing swings; 100
   *    such updates make the robot safe, 99 do not.
   * 3. From a 2 cm left support foot with the capture point 0.12 m right and 0.6 s
   *    left, the preferred swing time is 0.48 s, the first tenth-step whose
   *    prediction, about 0.52 m out, is within reach; 0.001 s left with a 0.002 s
   *    update stays 0.001 s; a capture point 1 m out has none, and the time ends
   *    below zero.
   * 4. With a large error a footstep 0.2 m right of the support moves into the
   *    region, recovering; a second check, recovering, moves nothing; nor does
   *    one with 0.05 s left, nor one with a small error, which counts toward
   *    safe.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Describes swing side choice, safe counter, reduced swing duration and the once-per-recovery adjustment rule.
   * @evidence contracts/development/testing.md#behavioral-verification Calls the recovery module over lateral and equidistant errors, repeated safe samples, unreachable points and late or repeated adjustment.
   * @evidence contracts/development/testing.md#independent-expectations The short-foot fixture first reaches the allowable region at 0.48 s, from direct exponential prediction. Safety starts at sample 100 and near touchdown prevents a new adjustment.
   */
  test("the push recovery is IHMC 201903's (`PushRecoveryControlModule` l.137-301)", (): void => {
    function box(
      cx: number,
      cy: number,
      hx: number,
      hy: number,
    ): Polygon.IPoint[] {
      return Polygon.hull([
        { x: cx - hx, y: cy - hy },
        { x: cx + hx, y: cy - hy },
        { x: cx + hx, y: cy + hy },
        { x: cx - hx, y: cy + hy },
      ]);
    }
    const support: Polygon.IPoint[] = Polygon.hull([
      ...box(0, 0.1, 0.1, 0.05),
      ...box(0, -0.1, 0.1, 0.05),
    ]);
    const feet: Polygon.IPoint[] = [
      { x: 0, y: 0.1 },
      { x: 0, y: -0.1 },
    ];
    const readDouble = Recovery.prepareDoubleSupport({
      dt: 0.002,
      period: 0.002,
    });
    function double(
      capture: Polygon.IPoint,
      desired: Polygon.IPoint = { x: 0, y: 0 },
      state: Recovery.IState = Recovery.initial(),
    ): Recovery.IDoubleSupportResult {
      return readDouble({
        state,
        capture,
        desired,
        support,
        feet,
      });
    }

    // 1. The farther foot swings; the left wins a tie.
    assert.equal(double({ x: 0, y: -0.3 }).swing, 0, "lateral");
    assert.equal(double({ x: 0.3, y: 0 }).swing, 1, "tie");

    // 2. No fall inside or near the plan; safe after a hundred updates.
    assert.equal(double({ x: 0, y: 0 }).swing, undefined, "inside");
    assert.equal(double({ x: 0, y: -0.3 }, { x: 0, y: -0.27 }).swing, undefined, "near plan");
    let state: Recovery.IState = Recovery.initial();
    for (let i: number = 0; i < 99; i++)
      state = double({ x: 0, y: 0 }, undefined, state).state;
    assert.equal(state.safe.value, false, "99 not safe");
    state = double({ x: 0, y: 0 }, undefined, state).state;
    assert.equal(state.safe.value, true, "100 safe");

    // 3. The preferred swing time.
    const bounds = { support: "left", footWidth: 0.1, range: 0.6 } as const;
    const foot = box(0, 0, 0.01, 0.01);
    const periods = { dt: 0.002, period: 0.002 };
    const preferred = Recovery.preparePreferredSwingTime(
      periods.dt,
      Region.prepareCompute(bounds)(foot),
    );
    const update = Recovery.prepareCheckAndUpdate(periods, bounds)(foot);
    assert.ok(nclose(
        preferred({ remaining: 0.6, omega: 3.2, capture: { x: 0, y: -0.12 } }),
        0.48,
        PhysicalTolerance.ACCUMULATED,
      ), "shrunk by tenths");
    assert.equal(preferred({ remaining: 0.001, omega: 3.2, capture: { x: 0, y: -0.12 } }), 0.001, "within one update");
    assert.ok(preferred({ remaining: 0.6, omega: 3.2, capture: { x: 0, y: -1 } }) < 0, "none");

    // 4. The footstep moves once, never near touchdown nor with a small error.
    function check(
      from: Recovery.IState,
      remaining: number,
    ): Recovery.ICheckAndUpdateResult {
      return update({
        state: from,
        remaining,
        omega: 3.2,
        capture: { x: 0, y: -0.12 },
        position: { x: 0, y: -0.2 },
        outline: box(0, -0.2, 0.1, 0.05),
      });
    }
    const large: Recovery.IState = { ...Recovery.initial(), large: true };
    const first: Recovery.ICheckAndUpdateResult = check(large, 0.6);
    assert.ok(first.adjusted &&
        first.state.recovering &&
        Polygon.prepareSignedDistance(first.region)(first.position) <=
          PhysicalTolerance.ACCUMULATED, "moved into region");
    assert.equal(check(first.state, 0.5).adjusted, false, "once");
    assert.equal(check(large, 0.05).adjusted, false, "near touchdown");
    const small: Recovery.ICheckAndUpdateResult = check(Recovery.initial(), 0.6);
    assert.ok(!small.adjusted && small.state.safe.count === 1, "small error");
  });
});
