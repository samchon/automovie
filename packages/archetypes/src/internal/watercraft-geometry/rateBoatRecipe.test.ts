import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rateBoatRecipe } from "./rateBoatRecipe";

describe("rateBoatRecipe", (): void => {
  test("takes a stroke for every 3 m the boat covers", (): void => {
    assert.equal(rateBoatRecipe(0), 0);
    assert.equal(rateBoatRecipe(1.5), 30);
    assert.equal(rateBoatRecipe(4.5), 90);
  });
});
