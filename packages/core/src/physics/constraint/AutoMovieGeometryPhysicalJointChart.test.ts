import { AutoMovieGeometryPhysicalJointChart } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreArticulation } from "../dynamics/AutoMovieCoreArticulation";

import { PhysicalTolerance } from "../../internal/test/engine/PhysicalTolerance";

describe("AutoMovieGeometryPhysicalJointChart.prepareCompose", (): void => {
  /**
   * A shoulder-like ball joint's chart composes
   * abduction about z, flexion about y and twist about x, each axis free within
   * its own range.
   *
   * Scenarios:
   *
   * 1. Inside: at chart angles (1.2, 0.9, 0.4), each inside its range although the
   *    independent twist coordinate of y reads past its end, the solver's
   *    measurement finds no excess.
   * 2. At chart angles (1.2, 1.1, 0.4), y exceeds its limit by 0.1 radians.
   */
  test("joint limits use the chart coordinates", (): void => {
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
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const failures: string[] = [];
    const rest: { position: IAutoMovieVector3; rotation: IAutoMovieQuaternion } =
      { position: zero, rotation: identity };

    const compose = AutoMovieGeometryPhysicalJointChart.prepareCompose(order);
    const measure =
      AutoMovieCoreArticulation.prepareMeasurePhysicalJointLimits(joint);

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

    // 2. Past the chart box on y.
    const past: IAutoMovieQuaternion = compose([1.2, 1.1, 0.4]);
    const excess: number = measure(rest, {
      position: zero,
      rotation: past,
    }).find((c): boolean => c.axis === "y")!.violation;
    if (Math.abs(excess - 0.1) > PhysicalTolerance.ACCUMULATED)
      failures.push(`the solver measures y's excess ${excess}, not 0.1`);
    assert.deepEqual(failures, [], "joint limits follow the chart");
  });
});
