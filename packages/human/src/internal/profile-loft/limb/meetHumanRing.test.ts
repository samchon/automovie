import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { meetHumanRing } from "./meetHumanRing";

/** A square of 20 mm whose middle lies 100 to the left and 5 ahead. */
const SQUARE: readonly (readonly [number, number])[] = [[90, -5], [90, 15], [110, 15], [110, -5]];

test.each([
  // From the middle of the square to its sides, with 0 to the middle of the body and 90 to the front.
  [[100, 700, 5], 0, [90, 700, 5]],
  [[100, 700, 5], 90, [100, 700, 15]],
  [[100, 700, 5], 180, [110, 700, 5]],
  [[100, 700, 5], 270, [100, 700, -5]],
  // From a point beside the middle, onto the same outline.
  [[95, 700, 0], 45, [90, 700, 5]],
  [[95, 700, 0], 180, [110, 700, 0]],
] as const)("from %j in %d degrees the outline is met at %j", (from, turn, met): void => {
  const point: AutoMovieVector3Tuple = meetHumanRing(SQUARE, [...from], turn);
  met.forEach((one, i) => assert.ok(Math.abs(point[i]! - one) < 1e-9, point.join(" ")));
});
