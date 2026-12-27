import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { frameHumanLimb } from "./frameHumanLimb";
import { placeHumanHeight } from "./placeHumanHeight";

const at = (...heights: number[]): AutoMovieVector3Tuple[] => heights.map((height, i) => [10 * i, height, 5 * i * i]);

test("beside a joint the rounded middle and not the straight bone has the height", (): void => {
  // At the joint of a bone of 100 and one of 300 the B-spline weighs the three by 1/8, 3/4 and 1/8.
  // The straight bones would have the height of 125 a twelfth of a bone farther on.
  assert.ok(Math.abs(placeHumanHeight(at(0, 100, 400), 125)! - 1) < 1e-12);
  assert.ok(Math.abs(placeHumanHeight(at(400, 100, 0), 125)! - 1) < 1e-12);
});

test.each([
  ["rises over bones of very different lengths", at(0, 100, 400, 450)],
  ["falls over bones of very different lengths", at(900, 500, 470, 60)],
  ["has a single bone", at(20, 320)],
])("the section at the place has the height where the limb %s", (_, joints): void => {
  const frame: ReturnType<typeof frameHumanLimb> = frameHumanLimb(joints, [0, 0, 1]);
  const [first, last]: [number, number] = [joints[0]![1], joints.at(-1)![1]];
  let before: number = -Infinity;
  for (let i: number = -5; i <= 45; ++i) {
    const height: number = first + (last - first) * i / 40;
    const place: number = placeHumanHeight(joints, height)!;
    assert.ok(Math.abs(frame(place).origin[1] - height) < 1e-9, `${place} lies at ${frame(place).origin[1]} and not at ${height}`);
    assert.ok(place > before, `${place} after ${before}`);
    before = place;
  }
});

test("a limb that turns back or lies level has no single place for a height", (): void => {
  for (const joints of [at(0, 100, 60), at(100, 0, 40), at(0, 0), at(0, 100, 100)])
    assert.equal(placeHumanHeight(joints, 50), null);
});
