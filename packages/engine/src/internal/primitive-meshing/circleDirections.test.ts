import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { circleDirections } from "./circleDirections";

describe("circleDirections", () => {
  test("lists segments + 1 unit directions from angle 0 through the closing turn", () => {
    const directions = circleDirections(4);
    assert.equal(directions.length, 5);
    assert.deepEqual(directions[0], [1, 0]);
    assert.ok(Math.abs(directions[1]![0]) <= 1e-15 && Math.abs(directions[1]![1] - 1) <= 1e-15);
    assert.ok(Math.abs(directions[2]![0] + 1) <= 1e-15 && Math.abs(directions[2]![1]) <= 1e-15);
    assert.ok(Math.abs(directions[4]![0] - 1) <= 1e-15 && Math.abs(directions[4]![1]) <= 1e-15);
    for (const [x, y] of circleDirections(7)) assert.ok(Math.abs(Math.hypot(x, y) - 1) <= 1e-15);
  });
});
