import type { IAutoMoviePhysicalJointAxis } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareJointChartAngles } from "./prepareJointChartAngles";
import { prepareJointChartCompose } from "./prepareJointChartCompose";

describe("prepareJointChartAngles", () => {
  const orders: IAutoMoviePhysicalJointAxis["axis"][][] = [
    ["x", "y", "z"],
    ["z", "x", "y"],
    ["y", "z", "x"],
    ["x", "z", "y"],
    ["z", "y", "x"],
    ["y", "x", "z"],
  ];

  test("reads back the chart angles a rotation was composed from, in every order", () => {
    for (const order of orders) {
      const compose = prepareJointChartCompose(order);
      const angles = prepareJointChartAngles(order);
      for (const values of [
        [0.3, -0.4, 1.1],
        [-1.2, 0.9, -2.5],
        [0, 0, 0],
      ]) {
        const read = angles(compose(values));
        read.forEach((value: number, at: number): void =>
          assert.ok(Math.abs(value - values[at]!) < 1e-9, `${order.join("")} ${at}`),
        );
      }
    }
  });

  test("puts the whole remaining turn on the first axis at gimbal lock", () => {
    const order: IAutoMoviePhysicalJointAxis["axis"][] = ["x", "y", "z"];
    const read = prepareJointChartAngles(order)(
      prepareJointChartCompose(order)([0.2, Math.PI / 2, 0.3]),
    );
    // The first and the third axes coincide, so their turns add.
    assert.ok(Math.abs(read[0]! - 0.5) < 1e-6);
    assert.ok(Math.abs(read[1]! - Math.PI / 2) < 1e-6);
    assert.equal(read[2], 0);
  });
});
