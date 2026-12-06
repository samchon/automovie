import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieEuler, IAutoMovieQuaternion } from "@automovie/interface";

import { prepareFromEuler } from "./prepareFromEuler";

const near = (q: IAutoMovieQuaternion, expected: IAutoMovieQuaternion): void => {
  for (const key of ["x", "y", "z", "w"] as const)
    assert.ok(Math.abs(q[key] - expected[key]) <= 1e-15, `${key}: ${q[key]}`);
};

describe("prepareFromEuler", () => {
  const fromEuler: (euler: IAutoMovieEuler) => IAutoMovieQuaternion =
    prepareFromEuler();

  test("builds one axis turn", () => {
    near(fromEuler({ x: 90, y: 0, z: 0, order: "XYZ" }), {
      x: Math.SQRT1_2,
      y: 0,
      z: 0,
      w: Math.SQRT1_2,
    });
  });

  test("multiplies the axis turns in the record's order", () => {
    // qX(90) qY(90) = (1/2, 1/2, 1/2, 1/2); qY(90) qX(90) flips z.
    near(fromEuler({ x: 90, y: 90, z: 0, order: "XYZ" }), {
      x: 0.5,
      y: 0.5,
      z: 0.5,
      w: 0.5,
    });
    near(fromEuler({ x: 90, y: 90, z: 0, order: "ZYX" }), {
      x: 0.5,
      y: 0.5,
      z: -0.5,
      w: 0.5,
    });
  });

  test("throws for an order letter that names no axis", () => {
    assert.throws(
      () =>
        fromEuler({
          x: 0,
          y: 0,
          z: 0,
          order: "XYW" as IAutoMovieEuler["order"],
        }),
      TypeError,
    );
  });
});
