import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFitTargetsError } from "./prepareHumanFitTargetsError";

describe("prepareHumanFitTargetsError", () => {
  const goal = { x: 1, y: 2, z: 3 };
  const point = { x: 1.5, y: 1, z: 3.25 };

  test("measures the point less the goal on every axis by default", () => {
    assert.deepEqual(prepareHumanFitTargetsError({ bone: "leftHand", goal })(point), {
      x: 0.5,
      y: -1,
      z: 0.25,
    });
  });

  test("zeroes the axes the target leaves free", () => {
    assert.deepEqual(
      prepareHumanFitTargetsError({ bone: "leftHand", goal, axes: ["y"] })(point),
      { x: 0, y: -1, z: 0 },
    );
  });

  test("refuses a negative bound when read, and admits a zero one", () => {
    const negative = prepareHumanFitTargetsError({ bone: "leftHand", goal, bound: -0.01 });
    assert.throws(() => negative(point), /nonnegative/);
    assert.deepEqual(
      prepareHumanFitTargetsError({ bone: "leftHand", goal, bound: 0 })(goal),
      { x: 0, y: 0, z: 0 },
    );
  });
});
