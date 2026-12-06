import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { driveBoatRecipe } from "./driveBoatRecipe";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

describe("driveBoatRecipe", (): void => {
  test("gives Kleshnev's 0.84 percent a stroke plus 25.1 percent inside the measured rates", (): void => {
    near(driveBoatRecipe(26), 0.4694);
    near(driveBoatRecipe(30), 0.503);
    near(driveBoatRecipe(36.5), 0.5576);
  });

  test("holds the rate at the measured range's ends", (): void => {
    near(driveBoatRecipe(10), driveBoatRecipe(26));
    near(driveBoatRecipe(48), driveBoatRecipe(36.5));
  });
});
