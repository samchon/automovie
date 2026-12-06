import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { seatAftCarRecipe } from "./seatAftCarRecipe";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

describe("seatAftCarRecipe", (): void => {
  test("reads the seat's distance aft of the heel off the seat height in millimetres", (): void => {
    // 270 mm: 793.7 + 243.91449 - 164.402622 = 873.211868 mm.
    near(seatAftCarRecipe(0.27), 0.873211868);
    // 400 mm: 793.7 + 361.3548 - 360.8288 = 794.226 mm.
    near(seatAftCarRecipe(0.4), 0.794226);
    near(seatAftCarRecipe(0), 0.7937);
  });
});
