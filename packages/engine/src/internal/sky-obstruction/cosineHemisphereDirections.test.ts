import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { cosineHemisphereDirections } from "./cosineHemisphereDirections";

function dot(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

describe("cosineHemisphereDirections", (): void => {
  test("returns unit vectors on the normal's side", (): void => {
    const normal: IAutoMovieVector3 = { x: 1, y: 2, z: -2 };
    const unit: IAutoMovieVector3 = { x: 1 / 3, y: 2 / 3, z: -2 / 3 };
    const directions: IAutoMovieVector3[] = cosineHemisphereDirections({ normal, count: 64 });
    assert.equal(directions.length, 64);
    for (const direction of directions) {
      assert.ok(Math.abs(dot(direction, direction) - 1) < 1e-12);
      assert.ok(dot(direction, unit) > 0);
    }
  });

  test("weights by cosine: the mean cosine tends to 2/3 and sample k has cosine sqrt(1 - (k + 1/2)/n)", (): void => {
    const count: number = 1024;
    const directions: IAutoMovieVector3[] = cosineHemisphereDirections({ normal: { x: 0, y: 0, z: 1 }, count });
    directions.forEach((direction: IAutoMovieVector3, index: number): void =>
      assert.ok(Math.abs(direction.z - Math.sqrt(1 - (index + 0.5) / count)) < 1e-12),
    );
    const mean: number = directions.reduce((sum: number, d: IAutoMovieVector3): number => sum + d.z, 0) / count;
    assert.ok(Math.abs(mean - 2 / 3) < 1e-3);
  });

  test("handles the south pole normal without a singular basis", (): void => {
    for (const direction of cosineHemisphereDirections({ normal: { x: 0, y: 0, z: -1 }, count: 8 }))
      assert.ok(direction.z < 0 && Math.abs(dot(direction, direction) - 1) < 1e-12);
  });

  test("refuses a nonpositive or fractional count and a zero normal", (): void => {
    assert.throws((): unknown => cosineHemisphereDirections({ normal: { x: 0, y: 0, z: 1 }, count: 0 }), /count/);
    assert.throws((): unknown => cosineHemisphereDirections({ normal: { x: 0, y: 0, z: 1 }, count: 1.5 }), /count/);
    assert.throws((): unknown => cosineHemisphereDirections({ normal: { x: 0, y: 0, z: 0 }, count: 4 }), /normal/);
  });
});
