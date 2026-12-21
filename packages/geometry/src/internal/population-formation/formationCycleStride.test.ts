import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { formationCycleStride } from "./formationCycleStride";

describe("formationCycleStride", (): void => {
  // A closed 2 m square in x/z: its horizontal path is 8 m, and half of it,
  // the reciprocating sweep, is 4 m.
  const square: readonly (readonly [number, number])[] = [
    [0, 0],
    [2, 0],
    [2, 2],
    [0, 2],
  ];

  function track(heights: readonly number[]): IAutoMovieVector3[] {
    return square.map(
      ([x, z], index: number): IAutoMovieVector3 =>
        ({ x, y: heights[index]!, z }),
    );
  }

  test("divides the lowest track's half path by its grounded fraction", (): void => {
    const cases: readonly (readonly [string, readonly number[], number])[] = [
      // Heights 0/1 alternate: two of four samples are at or below 0.5.
      ["half grounded", [0, 1, 0, 1], 4 / 0.5],
      // Only the first sample is at or below 0.5.
      ["quarter grounded", [0, 1, 1, 1], 4 / 0.25],
    ];
    for (const [name, heights, expected] of cases)
      assert.equal(formationCycleStride([track(heights)]), expected, name);
  });

  test("follows the lowest track and keeps the first of equally low tracks", (): void => {
    const raised: IAutoMovieVector3[] = [
      { x: 0, y: 1, z: 0 },
      { x: 9, y: 3, z: 9 },
    ];
    const first: IAutoMovieVector3[] = track([0, 1, 0, 1]);
    // Same lowest height, but a 2 m line walked out and back.
    const second: IAutoMovieVector3[] = [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 1, z: 0 },
    ];
    assert.equal(formationCycleStride([raised, first, second]), 8);
    assert.equal(formationCycleStride([second, first]), 1 / 0.5);
  });

  test("returns zero without a track or without horizontal travel", (): void => {
    assert.equal(formationCycleStride([]), 0, "no tracks");
    assert.equal(
      formationCycleStride([
        [{ x: 1, y: 0, z: 1 }, { x: 1, y: 2, z: 1 }],
      ]),
      0,
      "vertical bob only",
    );
  });
});
