import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ackermannCarRecipe } from "./ackermannCarRecipe";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);
}

describe("ackermannCarRecipe", (): void => {
  test("keeps the centre angle on the centreline and straight ahead at zero", (): void => {
    near(ackermannCarRecipe(20, 2.6, 0), 20);
    near(ackermannCarRecipe(0, 2.6, 0.8), 0);
  });

  test("points each wheel at the turn centre the centre angle sets", (): void => {
    // 45 degrees on a 2.5 m wheelbase turns about a centre 2.5 m to the side:
    // the inner wheel, 0.75 m nearer it, aims at atan(2.5 / 1.75), the outer
    // at atan(2.5 / 3.25).
    near(ackermannCarRecipe(45, 2.5, 0.75), (Math.atan(2.5 / 1.75) * 180) / Math.PI);
    near(ackermannCarRecipe(45, 2.5, -0.75), (Math.atan(2.5 / 3.25) * 180) / Math.PI);
  });

  test("turns the inner wheel past 90 degrees when the turn centre falls inside the track", (): void => {
    // A 2 m radius with the wheel 2.5 m to that side puts the centre behind it.
    near(ackermannCarRecipe(45, 2, 2.5), 180 - (Math.atan(2 / 0.5) * 180) / Math.PI);
  });
});
