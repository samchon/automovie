import type { IAutoMoviePhysicalJoint } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareXpbdJointChart } from "./prepareXpbdJointChart";

describe("prepareXpbdJointChart", () => {
  test("prepares no chart for a joint without an order", () => {
    assert.equal(prepareXpbdJointChart({ axes: [] } as unknown as IAutoMoviePhysicalJoint), undefined);
  });

  test("prepares the chart's nearest angles, composition and directions", () => {
    const chart = prepareXpbdJointChart({
      order: ["x", "y", "z"],
      axes: [
        { axis: "x", minimum: -1, maximum: 1 },
        { axis: "y", minimum: -1, maximum: 1 },
        { axis: "z", minimum: -1, maximum: 1 },
      ],
    } as unknown as IAutoMoviePhysicalJoint)!;
    const rotation = chart.compose([0.1, -0.2, 0.3]);
    chart.nearest(rotation).forEach((value: number, at: number): void =>
      assert.ok(Math.abs(value - [0.1, -0.2, 0.3][at]!) < 1e-9),
    );
    assert.equal(chart.directions([0, 0, 0]).length, 3);
  });
});
