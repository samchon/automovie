import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { fadeSecond } from "./fadeSecond";

/** Goes by 10 units each second up to 2 s and comes to rest at 3 s with an acceleration of -10. */
const COURSE: IAutoMovieStagedCurve = {
  kind: "scalar", width: 1, times: Float64Array.of(0, 2, 3),
  coefficients: Float64Array.of(0, 10, 0, 0, 20, 10, -5, 0),
};

test("a gain that its limit lets run out by the next boundary ends there", (): void => {
  // Over 0.5 s it takes 4 x 10 / 0.5 = 80.
  for (const curve of [COURSE, null]) assert.equal(fadeSecond(curve, 1.5, -10, 100, 2, 3), 2);
});

test("a gain takes the time that its limit asks for", (): void => {
  // 4 x 10 / 40 = 1 s, and at 2.5 s it slows down by 20 beside the 10 of the course.
  for (const curve of [COURSE, null]) assert.equal(fadeSecond(curve, 1.5, -10, 40, 2, 3), 2.5);
  // From 2 s on the course itself slows down by 10, which leaves 30 of 40 to a gain that slows down with it.
  assert.equal(fadeSecond(COURSE, 2, 6, 40, 2.1, 3), 2.8);
});

test("a gain that sharpens the course at its end takes longer", (): void => {
  // Over 2/3 s it would begin with 60, and end with 30 on a course that slows down by 40 there.
  const course: IAutoMovieStagedCurve = { ...COURSE, coefficients: Float64Array.of(0, 10, 0, 0, 20, 10, -20, 0) };
  const end: number = fadeSecond(course, 1.5, -10, 60, 1.6, 9);
  assert.ok(end > 1.5 + 2 / 3 && end <= 1.5 + 1.25 * 1.25, `it ends at ${end}`);
  assert.ok(20 / (end - 1.5) + 40 <= 60 + 1e-9, `it ends with ${20 / (end - 1.5) + 40}`);
});

test("a gain never lasts beyond the last second that it has", (): void => {
  assert.equal(fadeSecond(COURSE, 1.5, -10, 1, 2, 2.75), 2.75);
});
