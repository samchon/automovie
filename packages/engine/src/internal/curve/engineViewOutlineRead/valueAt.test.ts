import type { IAutoMovieViewOutline } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { valueAt } from "./valueAt";

const line: IAutoMovieViewOutline.IOutline = {
  knots: [],
  domain: [0, 2],
  ends: { bottom: 0 },
  parameter: undefined,
  spline: { xs: [0, 2], ys: [5, 7], curvatures: [0, 0] },
};

describe("valueAt", () => {
  test("evaluates the natural spline away from a pole", () => {
    assert.equal(valueAt(line, 1, 1), 6);
  });

  test("keeps an exact zero at a pole station", () => {
    assert.equal(valueAt(line, 0, 0), 0);
  });

  test("prefers the Hermite curve when present", () => {
    assert.equal(
      valueAt(
        {
          ...line,
          ends: {},
          hermite: {
            xs: [0, 2],
            ys: [0, 1],
            first: [0, 1],
            second: [0.5, 0.5],
            coefficients: [[0, 1, 0, 0, 0]],
          },
        },
        1,
        1,
      ),
      0.25,
    );
  });
});
