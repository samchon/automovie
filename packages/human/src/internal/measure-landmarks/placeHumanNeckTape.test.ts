import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { placeHumanNeckTape } from "./placeHumanNeckTape";

const GIRTH: number = 100 * Math.PI;
const NOTCH: AutoMovieVector3Tuple = [0, 1300, 0];
/** Three up for one ahead, so the way of 5 mm under the end of the throat is known in both. */
const THROAT: AutoMovieVector3Tuple = [0, 1330, 10];

const near = (actual: readonly number[], expected: readonly number[]): void =>
  assert.ok(actual.every((one, i) => Math.abs(one - expected[i]!) < 1e-9), `${actual.join(", ")} for ${expected.join(", ")}`);

test("the neck is taped on the throat a tenth of its radius under the floor of the chin", (): void => {
  const root: number = Math.sqrt(10);
  const point: AutoMovieVector3Tuple = placeHumanNeckTape({ way: [0, 0, -1], end: [0, 1390, 60] }, [NOTCH, THROAT], GIRTH);
  near(point, [0, 1390 - 5 * 3 / root, 30 - 5 / root]);
});

test("a throat that would meet the floor before its shortest end is taped under that end", (): void => {
  const [, height, ahead]: AutoMovieVector3Tuple = placeHumanNeckTape({ way: [0, 0, -1], end: [0, 1390, 20] }, [NOTCH, THROAT], GIRTH);
  const root: number = Math.sqrt(10);
  near([height, ahead], [1390 - 5 * 3 / root, 20 - 5 / root]);
});
