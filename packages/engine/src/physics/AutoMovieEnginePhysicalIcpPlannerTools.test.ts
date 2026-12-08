import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieEnginePhysicalIcpPlannerTools } from "../index";
import { PhysicalTolerance } from "../internal/test/engine/PhysicalTolerance";

describe("AutoMovieEnginePhysicalIcpPlannerTools", (): void => {
  /**
   * The 201903 planner's closed forms obey their definitions (`CapturePointTools`
   * l.601-642, l.678-733; `VelocityConstrainedPositionTrajectoryGenerator`
   * l.191-231).
   *
   * Scenarios, omega = sqrt(9.81 / 0.9):
   *
   * 1. A capture point over a constant pivot: its offset from the pivot grows by
   *    e^(omega t), and its rate is omega times that offset, the capture point's
   *    dynamics.
   * 2. A capture point within 1e-15 m of its pivot stays there at rest.
   * 3. A cubic meets both ends' points and rates, sits at its Hermite midpoint (z0 +
   *    z1) / 2 + T (v0 - v1) / 8, rests at its ends outside its time, and a zero
   *    duration gives the initial point and rate.
   * 4. Corner points: diverging from the exit corner over the exit pivot for the
   *    exit time reaches the next entry corner, and from the entry corner over
   *    the entry pivot for the entry time reaches the exit corner; a step with no
   *    swing has no corners and hands its entry pivot back.
   * 5. The mid-feet frame (`MovingMidFrameZUpFrame` l.37-60): halfway between the
   *    soles, its forward axis perpendicular to the left-to-right vector with the
   *    left sole on its left; facing +x for soles side by side along z; and the
   *    fallback's axis for coincident soles.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Explains constant-pivot evolution, cubic interpolation, corner chaining and the planar midfeet frame including degenerate inputs.
   * @evidence contracts/development/testing.md#behavioral-verification Calls each planner helper with an authored frequency, endpoint rates, positive and zero durations, and distinct or coincident soles.
   * @evidence contracts/development/testing.md#independent-expectations Exponential growth and the Hermite midpoint supply closed forms. Forward is perpendicular to the separation axis and the fallback fixes coincident soles.
   */
  test("the 201903 planner's closed forms obey their definitions (`CapturePointTools` l.601-642, l.678-733", (): void => {
    const tools = AutoMovieEnginePhysicalIcpPlannerTools;
    const omega: number = Math.sqrt(9.81 / 0.9);
    function near(
      title: string,
      a: { x: number; z: number },
      b: { x: number; z: number },
    ): void {
      return assert.ok(Math.abs(a.x - b.x) <= PhysicalTolerance.ROUNDING &&
          Math.abs(a.z - b.z) <= PhysicalTolerance.ROUNDING, `${title}: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`);
    }

    // 1. Divergence over a pivot.
    const pivot = { x: 0.05, z: -0.02 };
    const initial = { x: 0.08, z: 0.01 };
    const at = tools.prepareCapturePoint(omega, initial, pivot)(0.2);
    const growth: number = Math.exp(omega * 0.2);
    near("offset grows", at.position, {
      x: pivot.x + growth * (initial.x - pivot.x),
      z: pivot.z + growth * (initial.z - pivot.z),
    });
    near("dynamics", at.velocity, {
      x: omega * (at.position.x - pivot.x),
      z: omega * (at.position.z - pivot.z),
    });

    // 2. On the pivot.
    assert.deepEqual(tools.prepareCapturePoint(omega, pivot, { x: pivot.x + 1e-16, z: pivot.z })(
        0.3,
      ), {
        position: pivot,
        velocity: { x: 0, z: 0 },
      }, "on the pivot");

    // 3. The cubic.
    const cubic: AutoMovieEnginePhysicalIcpPlannerTools.ICubic = {
      duration: 0.4,
      initial: { x: 0.1, z: -0.2 },
      initialVelocity: { x: 0.3, z: 0.1 },
      final: { x: -0.05, z: 0.15 },
      finalVelocity: { x: -0.2, z: 0.4 },
    };
    const cubicAt = tools.prepareCubic(cubic);
    near("cubic start", cubicAt(0).position, cubic.initial);
    near("cubic start rate", cubicAt(0).velocity, cubic.initialVelocity);
    near("cubic end", cubicAt(0.4).position, cubic.final);
    near("cubic end rate", cubicAt(0.4).velocity, cubic.finalVelocity);
    near("cubic midpoint", cubicAt(0.2).position, {
      x: (0.1 - 0.05) / 2 + (0.4 * (0.3 + 0.2)) / 8,
      z: (-0.2 + 0.15) / 2 + (0.4 * (0.1 - 0.4)) / 8,
    });
    assert.deepEqual(cubicAt(-0.1), {
      position: cubic.initial,
      velocity: { x: 0, z: 0 },
    }, "before");
    assert.deepEqual(cubicAt(0.5), {
      position: cubic.final,
      velocity: { x: 0, z: 0 },
    }, "after");
    assert.deepEqual(tools.prepareCubic({ ...cubic, duration: 0 })(0), {
        position: cubic.initial,
        velocity: cubic.initialVelocity,
      }, "zero duration");

    // 4. Corner points.
    const entries = [
      { x: 0, z: 0 },
      { x: 0.3, z: 0.2 },
      { x: 0.6, z: 0 },
    ];
    const exits = [
      { x: 0.08, z: 0.02 },
      { x: 0.38, z: 0.18 },
      { x: 0.6, z: 0 },
    ];
    const swings = [0.6, 0.5];
    const swingSplits = [0.5, 0.4];
    const transfers = [0.25, 0.2, 0.3];
    const transferSplits = [0.5, 0.6, 0.5];
    const corners = tools.cornerPoints({
      entries,
      exits,
      swings,
      swingSplits,
      transfers,
      transferSplits,
      count: 2,
      omega,
    });
    for (const i of [0, 1]) {
      const onEntry: number =
        swings[i]! * swingSplits[i]! + transfers[i]! * (1 - transferSplits[i]!);
      const onExit: number =
        swings[i]! * (1 - swingSplits[i]!) +
        transfers[i + 1]! * transferSplits[i + 1]!;
      const next = i === 1 ? entries[2]! : corners.entries[1]!;
      near(
        `exit corner ${i} reaches the next entry`,
        tools.prepareCapturePoint(omega, corners.exits[i]!, exits[i]!)(onExit)
          .position,
        next,
      );
      near(
        `entry corner ${i} reaches the exit corner`,
        tools.prepareCapturePoint(omega, corners.entries[i]!, entries[i]!)(onEntry)
          .position,
        corners.exits[i]!,
      );
    }
    const skipped = tools.cornerPoints({
      entries,
      exits,
      swings: [0.6, undefined],
      swingSplits,
      transfers,
      transferSplits,
      count: 2,
      omega,
    });
    assert.ok(skipped.entries[1] === undefined && skipped.exits[1] === undefined, "no swing, no corner");
    const onExit: number = 0.6 * 0.5 + 0.2 * 0.6;
    near(
      "the skipped step's entry pivot is the next entry",
      tools.prepareCapturePoint(omega, skipped.exits[0]!, exits[0]!)(onExit).position,
      entries[1]!,
    );

    // 5. The mid-feet frame.
    function frame(x: number, z: number) {
      return {
        origin: { x, z },
        forward: { x: 1, z: 0 },
      };
    }
    const mid = tools.midFeet(frame(0, -0.1), frame(0.2, 0.1), frame(0, 0));
    near("mid origin", mid.origin, { x: 0.1, z: 0 });
    near("mid forward", mid.forward, {
      x: 0.2 / Math.hypot(0.2, 0.2),
      z: -0.2 / Math.hypot(0.2, 0.2),
    });
    near(
      "mid facing +x",
      tools.midFeet(frame(0, -0.1), frame(0, 0.1), frame(0, 0)).forward,
      { x: 1, z: 0 },
    );
    near(
      "mid fallback",
      tools.midFeet(frame(0, 0), frame(0, 0.0001), {
        origin: { x: 5, z: 5 },
        forward: { x: 0, z: 1 },
      }).forward,
      { x: 0, z: 1 },
    );
  });
});
