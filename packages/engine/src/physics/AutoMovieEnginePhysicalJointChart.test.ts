import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieEnginePhysicalJointChart,
  AutoMovieEnginePhysics,
} from "../index";
import { PhysicalTolerance } from "../internal/test/engine/PhysicalTolerance";

describe("AutoMovieEnginePhysicalJointChart.prepareCompose", (): void => {
  /**
   * A motor reads a chart joint's limits where the solver does: on the chart's
   * angles. The joint is a shoulder-like ball joint whose chart composes
   * abduction about z, flexion about y and twist about x, each axis free within
   * its own range.
   *
   * Scenarios:
   *
   * 1. Inside: at chart angles (1.2, 0.9, 0.4), each inside its range although the
   *    independent twist coordinate of y reads past its end, the solver's
   *    measurement finds no excess, a zero request projects to zero, the PD at
   *    its own target commands zero speed, and a request carrying y past its end
   *    within the substep is held to the rate that reaches that end from 0.9.
   * 2. Past: at chart angles (1.2, 1.1, 0.4), y 0.1 past its end, a zero request
   *    projects to the rate returning exactly the solver's measured excess over
   *    the substep, and to zero on the other axes.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Distinguishes chart limits from independent twist coordinates for combined shoulder rotation.
   * @evidence contracts/development/testing.md#behavioral-verification Supplies actual chart rotations inside and beyond a bound to the solver measurement, velocity projection and own-target motor calculation.
   * @evidence contracts/development/testing.md#independent-expectations At chart y = 0.9 the rate can reach the upper limit without crossing it. At y = 1.1 a zero request returns the measured 0.1 rad excess over the substep.
   */
  test("a motor reads a chart joint's limits where the solver does", (): void => {
    const order: IAutoMoviePhysicalJointAxis["axis"][] = ["z", "y", "x"];
    function axis(
      name: IAutoMoviePhysicalJointAxis["axis"],
      minimum: number,
      maximum: number,
    ): IAutoMoviePhysicalJointAxis {
      return {
        axis: name,
        minimum,
        maximum,
        stiffness: 50,
        damping: 5,
        maximumTorque: 100,
        channel: name,
      };
    }
    const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const joint: IAutoMoviePhysicalJoint = {
      id: "shoulder",
      parent: "trunk",
      child: "arm",
      parentFrame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      childFrame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      axes: [axis("z", -2, 1.5), axis("y", -1, 1), axis("x", -0.5, 0.5)],
      order,
    };
    const dt: number = 1 / 3840;
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const failures: string[] = [];
    const rest: { position: IAutoMovieVector3; rotation: IAutoMovieQuaternion } =
      { position: zero, rotation: identity };

    const compose = AutoMovieEnginePhysicalJointChart.prepareCompose(order);
    const measure =
      AutoMovieEnginePhysics.prepareMeasurePhysicalJointLimits(joint);
    const project = AutoMovieEnginePhysics.prepareProjectPhysicalJointVelocity(
      joint.axes,
      dt,
      order,
    );

    // 1. Inside the chart box, past it in the independent reading.
    const inside: IAutoMovieQuaternion = compose([1.2, 0.9, 0.4]);
    const twist: number = 2 * Math.atan2(inside.y, inside.w);
    if (!(twist > 1))
      failures.push(`the independent y reads ${twist}, not past its end`);
    const measured = measure(rest, {
      position: zero,
      rotation: inside,
    });
    if (measured.some((c): boolean => c.violation > PhysicalTolerance.ROUNDING))
      failures.push(
        `the solver measures an excess inside: ${JSON.stringify(measured)}`,
      );
    const still: IAutoMovieVector3 = project(inside, zero);
    if (Math.hypot(still.x, still.y, still.z) > PhysicalTolerance.ACCUMULATED)
      failures.push(`a zero request inside projects to ${JSON.stringify(still)}`);
    const command = AutoMovieEnginePhysics.preparePhysicalJointMotorCommand({
      joint,
      timestep: dt,
    })({
      current: inside,
      target: inside,
      velocity: zero,
      targetVelocity: zero,
      strength: 1,
    });
    for (const commanded of command.axes)
      if (Math.abs(commanded.speed) > PhysicalTolerance.ACCUMULATED)
        failures.push(
          `the PD at its target commands ${commanded.speed} rad/s on ${commanded.axis}`,
        );
    const held: IAutoMovieVector3 = project(inside, { x: 0, y: 0.5 / dt, z: 0 });
    if (Math.abs(held.y * dt - 0.1) > PhysicalTolerance.ACCUMULATED)
      failures.push(
        `a request past y's end is held to ${held.y * dt} rad over the substep, not 0.1`,
      );

    // 2. Past the chart box on y.
    const past: IAutoMovieQuaternion = compose([1.2, 1.1, 0.4]);
    const excess: number = measure(rest, {
      position: zero,
      rotation: past,
    }).find((c): boolean => c.axis === "y")!.violation;
    const back: IAutoMovieVector3 = project(past, zero);
    if (Math.abs(excess - 0.1) > PhysicalTolerance.ACCUMULATED)
      failures.push(`the solver measures y's excess ${excess}, not 0.1`);
    if (Math.abs(back.y * dt + excess) > PhysicalTolerance.ACCUMULATED)
      failures.push(
        `a zero request past y's end returns ${-back.y * dt} rad, the solver's excess ${excess}`,
      );
    if (
      Math.abs(back.x) > PhysicalTolerance.ACCUMULATED ||
      Math.abs(back.z) > PhysicalTolerance.ACCUMULATED
    )
      failures.push(
        `a zero request past y's end moves the other axes: ${JSON.stringify(back)}`,
      );
    assert.deepEqual(failures, [], "the motor reads the solver's chart limits");
  });
});
