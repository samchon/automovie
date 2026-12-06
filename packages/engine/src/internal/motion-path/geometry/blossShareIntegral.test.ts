import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { blossCurvatureShare } from "./blossCurvatureShare";
import { blossShareIntegral } from "./blossShareIntegral";

describe("blossShareIntegral", () => {
  test("integrates 3 t^2 - 2 t^3 from 0: 0 at the start and 1/2 over the whole easement", () => {
    assert.equal(blossShareIntegral(0), 0);
    assert.equal(blossShareIntegral(1), 0.5);
  });

  test("has the share as its derivative", () => {
    const h: number = 1e-5;
    for (const t of [0.2, 0.5, 0.9])
      assert.ok(Math.abs((blossShareIntegral(t + h) - blossShareIntegral(t - h)) / (2 * h) - blossCurvatureShare(t)) < 1e-9);
  });
});
