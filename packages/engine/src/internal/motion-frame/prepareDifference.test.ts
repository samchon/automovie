import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareDifference } from "./prepareDifference";

function at(x: number, rotation = { x: 0, y: 0, z: 0, w: 1 }): IAutoMovieRigidTransform {
  return { position: { x, y: 0, z: 0 }, rotation };
}

describe("prepareDifference", () => {
  test("reads central differences: (x+ - x-) / 2h and (x+ - 2 x + x-) / h^2", () => {
    const sample = prepareDifference(0.5)(at(0), at(1), at(3));
    assert.deepEqual(sample.velocity, { x: 3, y: 0, z: 0 });
    assert.deepEqual(sample.acceleration, { x: 4, y: 0, z: 0 });
  });

  test("is exact for a quadratic path x = t^2 at t = 1", () => {
    const h: number = 0.25;
    const sample = prepareDifference(h)(at((1 - h) ** 2), at(1), at((1 + h) ** 2));
    assert.equal(sample.velocity.x, 2);
    assert.equal(sample.acceleration.x, 2);
  });

  test("reads the angular velocity across the two neighbours and keeps the centre transform", () => {
    const here = at(0);
    const sample = prepareDifference(0.5)(at(0), here, at(0, { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }));
    assert.ok(Math.abs(sample.angularVelocity.y - Math.PI / 2) < 1e-15);
    assert.equal(sample.transform, here);
  });
});
