import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMoviePhysicalJointAxis,
  IAutoMoviePhysicalTracking,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieEnginePhysicalTracking as Tracking,
  AutoMovieEnginePhysicalTracking,
} from "../index";

/**
 * Allow 16 rounded operations at magnitudes up to 16 N in the rational and
 * length calculations.
 */
const FORCE_ROUNDING: number = 16 * 16 * Number.EPSILON;

describe("AutoMovieEnginePhysicalTracking", (): void => {
  /**
   * A one-axis tracking demand reaches its torque bound at full strength and withdraws all x effort at zero strength.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Checks that a one-axis tracking demand saturates at its torque cap and withdraws active effort at zero strength.
   * @evidence contracts/development/testing.md#behavioral-verification Calls the tracking torque operation for a 0.5 rad x target with identical axes, rates and inertia at strengths 1 and 0.
   * @evidence contracts/development/testing.md#independent-expectations Positive signed error demands positive x torque within 2 N·m and carries the x saturation flag. Zero strength makes x torque zero.
   */
  test("a one-axis tracking demand reaches its torque bound at full strength and withdraws all x effort at zero strength", (): void => {
    const axes: IAutoMoviePhysicalJointAxis[] = [
      {
        axis: "x",
        minimum: -1,
        maximum: 1,
        stiffness: 100,
        damping: 10,
        maximumTorque: 2,
        channel: "rotation.x",
      },
    ];
    const torque = Tracking.prepareTorque(axes, 1 / 120);
    const tracked: IAutoMoviePhysicalTracking.IResult = torque(
      { x: 0, y: 0, z: 0, w: 1 },
      { x: Math.sin(0.25), y: 0, z: 0, w: Math.cos(0.25) },
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 1, z: 1 },
      1,
    );
    const limp: IAutoMoviePhysicalTracking.IResult = torque(
      { x: 0, y: 0, z: 0, w: 1 },
      { x: Math.sin(0.25), y: 0, z: 0, w: Math.cos(0.25) },
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 1, z: 1 },
      0,
    );
    assert.ok(tracked.torque.x > 0 &&
        tracked.torque.x <= 2 &&
        tracked.saturated.includes("x") &&
        limp.torque.x === 0, "torque is bounded and withdrawal is physical");
  });
});

describe("AutoMovieEnginePhysicalTracking.prepareForce", (): void => {
  /**
   * The implicit root force balances spring error against next-step damping and
   * caps the norm of the result in newtons.
   *
   * Scenarios:
   *
   * 1. Mass 2 kg, stiffness 8, damping 4 and dt 1/4 s give the damping coefficient 6
   *    and denominator 7/4. Error (1, -1/2, 0) and velocity (3/4, -1/4, 1/2) give
   *    force (2, -10/7, -12/7) N. Doubling the inputs doubles each component
   *    while the cap remains inactive.
   * 2. With zero velocity and dt = 0 the force is the spring term. A (3, 4, 0) N
   *    demand limited to 2 N retains direction (3/5, 4/5, 0).
   * 3. A zero cap or zero error and velocity yield zero force.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Defines the implicit spring-damping force, whole-vector norm cap and absence of force under zero cap or demand.
   * @evidence contracts/development/testing.md#behavioral-verification Computes force for fixed mass, stiffness, damping and velocity, doubles inputs, tests a norm-limited demand and checks zero cases.
   * @evidence contracts/development/testing.md#independent-expectations Backward implicit damping gives denominator 7/4 and force (2, -10/7, -12/7) N. A cap of 2 N on a 3–4 vector preserves its 3/5 and 4/5 directions.
   */
  test("the implicit root force balances spring error against next-step damping and caps the norm of the result in newtons", (): void => {
    const error: IAutoMovieVector3 = { x: 1, y: -0.5, z: 0 };
    const velocity: IAutoMovieVector3 = { x: 0.75, y: -0.25, z: 0.5 };
    const rest: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    assert.ok(vclose(
        AutoMovieEnginePhysicalTracking.prepareForce(0.25)(
          error,
          velocity,
          2,
          8,
          4,
          12,
        ),
        { x: 2, y: -10 / 7, z: -12 / 7 },
        FORCE_ROUNDING,
      ) &&
        vclose(
          AutoMovieEnginePhysicalTracking.prepareForce(0.25)(
            { x: 2, y: -1, z: 0 },
            { x: 1.5, y: -0.5, z: 1 },
            2,
            8,
            4,
            12,
          ),
          { x: 4, y: -20 / 7, z: -24 / 7 },
          FORCE_ROUNDING,
        ), "implicit spring and damping terms oppose velocity and scale linearly within the cap");
    assert.ok(vclose(
        AutoMovieEnginePhysicalTracking.prepareForce(0)(
          { x: 3 / 8, y: 1 / 2, z: 0 },
          rest,
          2,
          8,
          4,
          2,
        ),
        { x: 6 / 5, y: 8 / 5, z: 0 },
        FORCE_ROUNDING,
      ), "the cap rescales the whole force rather than limiting its components individually");
    assert.ok(vclose(
        AutoMovieEnginePhysicalTracking.prepareForce(0.25)(
          error,
          velocity,
          2,
          8,
          4,
          0,
        ),
        rest,
        FORCE_ROUNDING,
      ) &&
        vclose(
          AutoMovieEnginePhysicalTracking.prepareForce(0.25)(
            rest,
            rest,
            2,
            8,
            4,
            12,
          ),
          rest,
          FORCE_ROUNDING,
        ), "zero cap and zero demand each produce zero force");
  });
});
