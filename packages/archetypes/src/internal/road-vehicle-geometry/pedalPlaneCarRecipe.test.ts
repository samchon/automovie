import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { pedalPlaneCarRecipe } from "./pedalPlaneCarRecipe";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);
}

describe("pedalPlaneCarRecipe", (): void => {
  test("reads the pedal plane angle off the seat height in centimetres", (): void => {
    // 27 cm: 78.96 - 4.05 - 12.6117.
    near(pedalPlaneCarRecipe(0.27), 62.2983);
    // 10 cm: 78.96 - 1.5 - 1.73.
    near(pedalPlaneCarRecipe(0.1), 75.73);
    near(pedalPlaneCarRecipe(0), 78.96);
  });

  test("lays the pedal flatter as the seat rises", (): void => {
    assert.ok(pedalPlaneCarRecipe(0.35) < pedalPlaneCarRecipe(0.2));
  });
});
