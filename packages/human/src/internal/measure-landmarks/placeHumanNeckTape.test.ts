import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { placeHumanNeckTape } from "./placeHumanNeckTape";

const NOTCH: AutoMovieVector3Tuple = [0, 1300, 0];
/** Three up for one ahead. */
const THROAT: AutoMovieVector3Tuple = [0, 1330, 10];
/** A ring that falls by one in ten towards the front. It meets the throat at 1360, 20 ahead. */
const BASE: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [[0, 1372, -100], [0, 1366, -40]];

const near = (actual: readonly number[], expected: readonly number[]): void =>
  assert.ok(actual.every((one, i) => Math.abs(one - expected[i]!) < 1e-9), `${actual.join(", ")} for ${expected.join(", ")}`);

test("the neck is taped on the throat between the floor of the chin and the ring of the base", (): void => {
  near(placeHumanNeckTape({ way: [0, 0, -1], end: [0, 1390, 60] }, [NOTCH, THROAT], BASE), [0, 1390 - 0.3 * 30, 30 - 0.3 * 10]);
});

test("a throat that would meet the floor before its shortest end is taped under that end", (): void => {
  const [, height, ahead]: AutoMovieVector3Tuple = placeHumanNeckTape({ way: [0, 0, -1], end: [0, 1390, 20] }, [NOTCH, THROAT], BASE);
  // The way down counts along the throat, on which the end lies a little nearer to the ring than its height tells.
  const down: number = 0.3 * (30 * 3 + 0 * 1) / 10;
  near([height, ahead], [1390 - 3 * down, 20 - down]);
});

test("under a chin that hangs down to the ring the corner itself is taped", (): void => {
  near(placeHumanNeckTape({ way: [0, 0, -1], end: [0, 1345, 60] }, [NOTCH, THROAT], BASE), [0, 1345, 15]);
});

test("a base parallel to the throat leaves the tape at the chin", (): void => {
  const floor: Parameters<typeof placeHumanNeckTape>[0] = { way: [0, 0, -1], end: [0, 1390, 60] };
  near(placeHumanNeckTape(floor, [NOTCH, THROAT], [[0, 1300, -50], [0, 1330, -40]]), [0, 1390, 30]);
});

test("a parallel chin floor has only its shortest end", (): void => {
  const floor: Parameters<typeof placeHumanNeckTape>[0] = { way: [0, -1, 0], end: [0, 1340, 10] };
  near(placeHumanNeckTape(floor, [NOTCH, [0, 1340, 0]], BASE), floor.end);
});
