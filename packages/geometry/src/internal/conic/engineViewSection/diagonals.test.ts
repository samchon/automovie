import assert from "node:assert/strict";
import { test } from "vitest";

import { bare } from "./bare";
import { diagonals } from "./diagonals";
import type { IAutoMovieViewSection } from "../../../geometry/loft/IAutoMovieViewSection";
import type { IAutoMovieQuarters } from "../../../geometry/construction/IAutoMovieQuarters";

const E: number = Math.SQRT2 - 1;
const box: IAutoMovieViewSection.IBox = { extents: [3, 2, 3, 2] };
const shoulders: IAutoMovieQuarters<number> = [E, E, E, E];

test("reads the ellipse toward each box corner at the corner's distance over sqrt 2", (): void => {
  // The corner (a, b) scaled by 1/sqrt(2) lies on x^2/a^2 + y^2/b^2 = 1.
  for (const value of diagonals(bare(box, shoulders))) assert.ok(Math.abs(value - Math.sqrt(13 / 2)) < 1e-14);
});

test("keeps zero for a failed source", (): void => {
  assert.deepEqual(diagonals(bare(box, [0, E, E, E])), [0, 0, 0, 0]);
});
