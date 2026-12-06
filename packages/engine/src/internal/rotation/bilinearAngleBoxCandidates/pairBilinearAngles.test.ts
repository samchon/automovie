import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { pairBilinearAngles } from "./pairBilinearAngles";

describe("pairBilinearAngles", () => {
  test("pairs a flat coordinate list", () => {
    assert.deepEqual(pairBilinearAngles([1, 2, -3, 4]), [
      [1, 2],
      [-3, 4],
    ]);
  });

  test("pairs an empty list as no pairs", () => {
    assert.deepEqual(pairBilinearAngles([]), []);
  });

  test("keeps an unrepresentable result", () => {
    assert.equal(pairBilinearAngles(null), null);
  });
});
