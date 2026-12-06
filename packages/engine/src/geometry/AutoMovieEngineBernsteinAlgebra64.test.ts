import { AutoMovieEngineBernsteinAlgebra64 as B } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit.ts";

describe("AutoMovieEngineBernsteinAlgebra64", () => {
  test("evaluates scalar and vector polynomials through quartic degree and copies endpoints", (): void => {
    function p(x: number, y: number, z: number): AutoMovieVector3Tuple {
      return [x, y, z];
    }

    assert.deepStrictEqual(B.choose(5, 2), 10, "C(5,2)");
    assert.deepStrictEqual(B.choose(6, 3), 20, "C(6,3)");
    assert.deepStrictEqual(B.choose(4, 0), 1, "C(4,0)");
    assert.deepStrictEqual(B.choose(4, 4), 1, "C(4,4)");

    assert.deepStrictEqual(B.scalar([7], 0.3), 7, "constant");
    assert(nclose(B.scalar([1, 3], 0.25), 1.5, 1e-12), "linear");
    assert(nclose(B.scalar([0, 1, 0], 0.5), 0.5, 1e-12), "quadratic");
    assert(nclose(B.scalar([0, 0, 0, 1], 0.5), 0.125, 1e-12), "cubic");
    assert(nclose(B.scalar([0, 0, 0, 0, 1], 0.5), 0.0625, 1e-12), "quartic");
    assert.deepStrictEqual(B.scalar([4, 9, 5], 0), 4, "start");
    assert.deepStrictEqual(B.scalar([4, 9, 5], 1), 5, "end");

    const line: AutoMovieVector3Tuple[] = [p(0, 0, 0), p(2, 4, 6)];
    assert.deepStrictEqual(B.value(line, 0.5), p(1, 2, 3), "midpoint");
    assert.deepStrictEqual(B.value(line, 0), p(0, 0, 0), "start point");
    assert(B.value(line, 0) !== line[0], "start is a copy");
    assert.deepStrictEqual(B.value(line, 1), p(2, 4, 6), "end point");
  });

  test("differentiates and elevates scalar and vector coefficients without changing the curve", (): void => {
    function p(x: number, y: number, z: number): AutoMovieVector3Tuple {
      return [x, y, z];
    }

    const line: AutoMovieVector3Tuple[] = [p(0, 0, 0), p(2, 4, 6)];

    const quadratic: AutoMovieVector3Tuple[] = [
      p(0, 0, 0),
      p(2, 0, 0),
      p(2, 2, 0),
    ];
    assert.deepStrictEqual(
      B.tangent(quadratic),
      [
      p(4, 0, 0),
      p(0, 4, 0),
    ],
      "tangent",
    );
    assert.deepStrictEqual(
      B.tangent(quadratic, 0.5),
      [
      p(2, 0, 0),
      p(0, 2, 0),
    ],
      "scaled tangent",
    );
    assert.deepStrictEqual(B.dScalar([1, 3, 2]), [4, -2], "dScalar");
    assert.deepStrictEqual(B.dScalar([1, 3, 2], 0.5), [2, -1], "dScalar scaled");
    assert.deepStrictEqual(B.dScalar([5]), [0], "dScalar constant");

    assert.deepStrictEqual(
      B.elevateScalar([1, 3], 2),
      [1, 2, 3],
      "elevate scalar",
    );
    assert.deepStrictEqual(B.elevateScalar([1, 3], 1), [1, 3], "same degree");
    assert(throwsError(() => B.elevateScalar([1, 2, 3], 1)), "reduction");
    assert.deepStrictEqual(
      B.elevate(line, 2),
      [
      p(0, 0, 0),
      p(1, 2, 3),
      p(2, 4, 6),
    ],
      "elevate vector",
    );
  });

  test("scales, adds and multiplies coefficients at the resulting degree", (): void => {
    function p(x: number, y: number, z: number): AutoMovieVector3Tuple {
      return [x, y, z];
    }

    assert.deepStrictEqual(B.product([1, 3], [2, 2]), [2, 4, 6], "product");
    assert.deepStrictEqual(
      B.productV([1, 3], [p(1, 0, 0), p(1, 0, 0)]),
      [p(1, 0, 0), p(2, 0, 0), p(3, 0, 0)],
      "product vector",
    );

    assert.deepStrictEqual(
      B.add([p(0, 0, 0), p(2, 0, 0)], [p(0, 0, 0), p(1, 0, 0), p(0, 0, 0)], 2),
      [p(0, 0, 0), p(3, 0, 0), p(2, 0, 0)],
      "add",
    );
    assert.deepStrictEqual(B.addS([0, 2], [0, 1, 0]), [0, 2, 2], "add scalar");
    assert.deepStrictEqual(B.scale([p(1, 2, 3)], 2), [p(2, 4, 6)], "scale");
  });
});
