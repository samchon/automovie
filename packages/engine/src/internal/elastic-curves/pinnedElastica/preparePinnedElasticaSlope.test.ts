import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { preparePinnedElasticaSlope } from "./preparePinnedElasticaSlope";

describe("preparePinnedElasticaSlope", () => {
  test("leaves the ends at ±θ0 with k = sin(θ0 / 2), and is flat at the middle", () => {
    const theta0: number = Math.PI / 3;
    const slope = preparePinnedElasticaSlope(Math.sin(theta0 / 2) ** 2);
    assert.ok(Math.abs(slope(0) - theta0) <= 1e-12);
    assert.ok(Math.abs(slope(1) + theta0) <= 1e-12);
    assert.ok(Math.abs(slope(0.5)) <= 1e-15);
  });

  test("is odd about the middle of the arc", () => {
    const slope = preparePinnedElasticaSlope(0.4);
    for (const r of [0.1, 0.27, 0.43])
      assert.ok(Math.abs(slope(r) + slope(1 - r)) <= 1e-14, `${r}`);
  });

  test("reads zero everywhere for the straight rod", () => {
    const slope = preparePinnedElasticaSlope(0);
    assert.equal(slope(0), 0);
    assert.equal(slope(0.8), 0);
  });
});
