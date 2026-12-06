import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareJointChartCompose } from "./prepareJointChartCompose";
import { prepareJointChartNearest } from "./prepareJointChartNearest";

describe("prepareJointChartNearest", () => {
  const compose = prepareJointChartCompose(["x", "y", "z"]);
  const near = (read: readonly number[], expected: readonly number[]): boolean =>
    read.every((value: number, at: number): boolean => Math.abs(value - expected[at]!) < 1e-9);

  test("refuses a joint without a chart", () => {
    assert.throws(
      () => prepareJointChartNearest({ axes: [] }),
      /A joint without a chart has no chart angles/,
    );
  });

  test("reads the principal angles when they sit inside the ranges", () => {
    const nearest = prepareJointChartNearest({
      order: ["x", "y", "z"],
      axes: [
        { axis: "x", minimum: -1, maximum: 1 },
        { axis: "y", minimum: -1, maximum: 1 },
        { axis: "z", minimum: -1, maximum: 1 },
      ],
    });
    assert.ok(near(nearest(compose([0.2, -0.3, 0.4])), [0.2, -0.3, 0.4]));
  });

  test("takes the other Euler branch when it sits closer to the ranges", () => {
    // (0.2 + pi, pi - 2, 0.3 + pi) is the same rotation as (0.2, 2, 0.3); the
    // middle range admits only the principal branch's |b| < pi / 2 reading.
    const nearest = prepareJointChartNearest({
      order: ["x", "y", "z"],
      axes: [
        { axis: "x", minimum: -4, maximum: 4 },
        { axis: "y", minimum: 1.5, maximum: 2.5 },
        { axis: "z", minimum: -4, maximum: 4 },
      ],
    });
    const read = nearest(compose([0.2, 2, 0.3]));
    assert.ok(near(read, [0.2, 2, 0.3]), read.join());
  });

  test("unwraps an angle by a whole turn into a range past a half turn", () => {
    const nearest = prepareJointChartNearest({
      order: ["x", "y", "z"],
      axes: [
        { axis: "x", minimum: -1, maximum: 1 },
        { axis: "y", minimum: -1, maximum: 1 },
        { axis: "z", minimum: 2.5, maximum: 4 },
      ],
    });
    const read = nearest(compose([0.1, 0.2, 3.5]));
    assert.ok(near(read, [0.1, 0.2, 3.5]), read.join());
  });

  test("reads a led chart when only the later axes are free", () => {
    const nearest = prepareJointChartNearest({
      order: ["x", "y", "z"],
      axes: [
        { axis: "y", minimum: -1, maximum: 1 },
        { axis: "z", minimum: -1, maximum: 1 },
      ],
    });
    assert.ok(near(nearest(compose([0, 0.3, 0.5])), [0, 0.3, 0.5]));
  });
});
