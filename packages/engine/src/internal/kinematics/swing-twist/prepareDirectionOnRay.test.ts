import type { IAutoMovieSwingTwistBasis, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareDirectionOnRay } from "./prepareDirectionOnRay";

const BASIS: IAutoMovieSwingTwistBasis.IBasis = {
  u: { x: 0, y: 0, z: 1 },
  f: { x: 1, y: 0, z: 0 },
  a: { x: 0, y: 1, z: 0 },
  e1: { x: 1, y: 0, z: 0 },
  // u x e1 = z x x = +y.
  e2: { x: 0, y: 1, z: 0 },
};

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const key of ["x", "y", "z"] as const) assert.ok(Math.abs(actual[key] - expected[key]) <= 1e-12, `${key}: ${actual[key]} vs ${expected[key]}`);
}

describe("prepareDirectionOnRay", () => {
  test("is the rest direction at no swing", () => {
    near(prepareDirectionOnRay(BASIS)(0, 1, 0), { x: 0, y: 0, z: 1 });
  });

  test("is cos s u + sin s (cos a e1 + sin a e2)", () => {
    const onRay = prepareDirectionOnRay(BASIS);
    near(onRay(Math.PI / 2, 0, 1), { x: 0, y: 1, z: 0 });
    near(onRay(Math.PI / 3, Math.SQRT1_2, Math.SQRT1_2), { x: (Math.sqrt(3) / 2) * Math.SQRT1_2, y: (Math.sqrt(3) / 2) * Math.SQRT1_2, z: 0.5 });
  });
});
