import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareResolveCenterOfMassMargin } from "./prepareResolveCenterOfMassMargin";
import type { IAutoMovieVector3 } from "@automovie/interface";

const square = [
  { x: 0, y: 0, z: 0 },
  { x: 1, y: 0, z: 0 },
  { x: 1, y: 0, z: 1 },
  { x: 0, y: 0, z: 1 },
];

describe("prepareResolveCenterOfMassMargin", (): void => {
  test("is the distance to the nearest edge, positive inside the floor hull", (): void => {
    const margin = prepareResolveCenterOfMassMargin(square);
    assert.ok(Math.abs(margin({ x: 0.5, y: 1, z: 0.5 }) - 0.5) <= 1e-15);
    assert.ok(Math.abs(margin({ x: 0.25, y: 0.9, z: 0.5 }) - 0.25) <= 1e-15);
  });

  test("is negative outside the hull", (): void => {
    const margin = prepareResolveCenterOfMassMargin(square);
    assert.ok(Math.abs(margin({ x: 2, y: 1, z: 0.5 }) + 1) <= 1e-15);
  });

  test("refuses an empty support", (): void => {
    assert.throws((): unknown => prepareResolveCenterOfMassMargin([]), /needs a support point/);
  });
});


const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function close(actual: number, expected: number, tolerance = 1e-12): void {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${expected}, received ${actual}`,
  );
}

describe("centre of mass and balance", () => {

  test("measures signed horizontal clearance to the support boundary", () => {
    const rim: IAutoMovieVector3[] = [ORIGIN, { x: 2, y: 2, z: 0 }];
    const margin = prepareResolveCenterOfMassMargin([
      ...rim,
      { x: 2, y: 0, z: 2 },
      { x: 0, y: -1, z: 2 },
      { x: 1, y: 0, z: 0.5 },
    ]);
    close(margin({ x: 1, y: 100, z: 1 }), 1);
    close(margin({ x: 1, y: 0, z: 2.25 }), -0.25);
    close(margin({ x: 2, y: 0, z: 1 }), 0);
    const segment = prepareResolveCenterOfMassMargin(rim);
    close(segment({ x: 1, y: 9, z: 0 }), 0);
    close(segment({ x: 1, y: 0, z: 0.25 }), -0.25);
    assert.throws(
      () => prepareResolveCenterOfMassMargin([]),
      /support point/,
    );
  });
});
