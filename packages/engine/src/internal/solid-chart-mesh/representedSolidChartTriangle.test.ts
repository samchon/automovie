import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { representedSolidChartTriangle } from "./representedSolidChartTriangle";

describe("representedSolidChartTriangle", () => {
  const ccw: AutoMovieVector2Tuple[] = [
    [0, 0],
    [1, 0],
    [0, 1],
  ];

  test("admits a positive triangle in an open chart", () => {
    assert.equal(representedSolidChartTriangle(ccw, undefined, false), true);
  });

  test("refuses a negative or collapsed triangle", () => {
    assert.equal(representedSolidChartTriangle([ccw[0]!, ccw[2]!, ccw[1]!], undefined, false), false);
    assert.equal(
      representedSolidChartTriangle(
        [
          [0, 0],
          [1, 1],
          [2, 2],
        ],
        undefined,
        false,
      ),
      false,
    );
  });

  test("admits a phase span below half the period", () => {
    assert.equal(representedSolidChartTriangle(ccw, 4, true), true);
  });

  test("refuses a phase span over half the period", () => {
    assert.equal(representedSolidChartTriangle(ccw, 1.5, false), false);
  });

  test("refuses a span of exactly half the period only when indexed", () => {
    assert.equal(representedSolidChartTriangle(ccw, 2, false), true);
    assert.equal(representedSolidChartTriangle(ccw, 2, true), false);
  });
});
