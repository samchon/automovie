import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { constructionSplitRealizeGraded } from "./constructionSplitRealizeGraded";

describe("constructionSplitRealizeGraded", () => {
  const square = (side: number): AutoMovieVector3Tuple[] => [
    [0, 0, 0],
    [side, 0, 0],
    [side, side, 0],
    [0, side, 0],
  ];

  test("grows rows by half from the loop's column spacing, then scales them to the length", () => {
    // Spacing 1 against the coarse 5: rows 1, 1.5, 2.25, 3.375, then 5, ending at 13.125.
    const scale: number = 10 / 13.125;
    assert.deepEqual(
      constructionSplitRealizeGraded(10, 2, square(1)),
      [0, 1 * scale, 2.5 * scale, 4.75 * scale, 8.125 * scale, 10],
    );
  });

  test("keeps the declared rows when the loop's columns are farther apart", () => {
    assert.deepEqual(constructionSplitRealizeGraded(10, 4, square(10)), [0, 2.5, 5, 7.5, 10]);
  });

  test("ends exactly at the length", () => {
    const stations: number[] = constructionSplitRealizeGraded(0.7, 3, square(0.1));
    assert.equal(stations.at(-1), 0.7);
    stations.slice(1).forEach((s: number, k: number): void => assert.ok(s > stations[k]!));
  });
});
