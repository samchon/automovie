import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSubjectBox } from "@automovie/interface";

import { subjectBoxesOverlap } from "./subjectBoxesOverlap";

const box = (min: [number, number, number], max: [number, number, number]): IAutoMovieSubjectBox => ({
  min: { x: min[0], y: min[1], z: min[2] },
  max: { x: max[0], y: max[1], z: max[2] },
});
const both = (a: IAutoMovieSubjectBox, b: IAutoMovieSubjectBox): [boolean, boolean] => [subjectBoxesOverlap(a, b), subjectBoxesOverlap(b, a)];
const UNIT: IAutoMovieSubjectBox = box([0, 0, 0], [1, 1, 1]);

describe("subjectBoxesOverlap", (): void => {
  test("counts touching faces, edges and corners and a nested box as overlap in either order", (): void => {
    for (const other of [
      box([1, 0, 0], [2, 1, 1]),
      box([1, 1, 0], [2, 2, 1]),
      box([1, 1, 1], [2, 2, 2]),
      box([0.25, 0.25, 0.25], [0.75, 0.75, 0.75]),
    ])
      assert.deepEqual(both(UNIT, other), [true, true], JSON.stringify(other));
  });

  test("separates boxes one representable step apart on any single axis", (): void => {
    const next: number = 1 + Number.EPSILON;
    for (const other of [
      box([next, 0, 0], [2, 1, 1]),
      box([0, next, 0], [1, 2, 1]),
      box([0, 0, next], [1, 1, 2]),
    ])
      assert.deepEqual(both(UNIT, other), [false, false], JSON.stringify(other));
  });
});
