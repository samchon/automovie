import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rangesWheelchairRecipe } from "./rangesWheelchairRecipe";

function near(actual: number | undefined, expected: number): void {
  assert.ok(actual !== undefined, `${expected} is stated`);
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

describe("rangesWheelchairRecipe", (): void => {
  test("bands the footrest's reach and a length the row gives as a range", (): void => {
    const bands = rangesWheelchairRecipe("selfPropelled", "ergo3-410-7");
    near(bands.footDrop?.minimum, 0.385);
    near(bands.footDrop?.maximum, 0.46);
    near(bands.length?.minimum, 1.01);
    near(bands.length?.maximum, 1.03);
  });

  test("leaves a single-figure length to the model's own figures", (): void => {
    const bands = rangesWheelchairRecipe("selfPropelled", "sErgo125-400-7");
    near(bands.footDrop?.minimum, 0.335);
    assert.equal(bands.length, undefined);
  });
});
