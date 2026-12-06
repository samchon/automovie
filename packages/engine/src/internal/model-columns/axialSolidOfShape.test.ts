import type { IAutoMoviePrimitiveShape } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { axialSolidOfShape } from "./axialSolidOfShape";

/** cos(π / 16): the 16-segment radial polygon's apothem. */
const A: number = Math.cos(Math.PI / 16);
/** cos(π / 24): the 12-ring sphere's half latitude step. */
const C: number = Math.cos(Math.PI / 24);

function solid(shape: IAutoMoviePrimitiveShape) {
  return axialSolidOfShape({ type: "primitive", shape });
}

describe("axialSolidOfShape", (): void => {
  test("a box holds its own half extents", (): void => {
    assert.deepEqual(solid({ type: "box", width: 2, height: 4, depth: 6 }), {
      across: 1,
      deep: 3,
      centre: 0,
      half: 2,
    });
  });

  test("a cylinder or capsule holds its apothem over its straight height", (): void => {
    const expected = { across: 2 * A, deep: 2 * A, centre: 0, half: 1.5 };
    assert.deepEqual(solid({ type: "cylinder", radius: 2, height: 3 }), expected);
    assert.deepEqual(solid({ type: "capsule", radius: 2, height: 3 }), expected);
  });

  test("a cone holds half its base apothem over its wider half", (): void => {
    assert.deepEqual(solid({ type: "cone", radius: 2, height: 4 }), {
      across: A,
      deep: A,
      centre: 1,
      half: 1,
    });
  });

  test("a sphere holds the cylinder of equal radius and half height inside its core ball", (): void => {
    const core: number = (3 * A * C) / Math.SQRT2;
    assert.deepEqual(solid({ type: "sphere", radius: 3 }), {
      across: core,
      deep: core,
      centre: 0,
      half: core,
    });
    // r² + h² = ρ²: the column's rim touches the core ball.
    assert.ok(Math.abs(2 * core * core - (3 * A * C) ** 2) < 1e-14);
  });

  test("a plane and a non-primitive hold nothing", (): void => {
    assert.equal(solid({ type: "plane", width: 1, depth: 1 } as IAutoMoviePrimitiveShape), null);
    assert.equal(
      axialSolidOfShape({ type: "mesh" } as Parameters<typeof axialSolidOfShape>[0]),
      null,
    );
  });
});
