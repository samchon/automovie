import type { AutoMovieBodySide } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { footfallsOf } from "./footfallsOf";

const stepsOf = (...sides: readonly AutoMovieBodySide[]) => sides.map((side, index) => ({ side, name: `step ${index + 1}` }));

test("each foot stands from its landing until its own next step, whoever steps between", (): void => {
  const { stands } = footfallsOf(stepsOf("left", "left", "right", "left"));
  assert.deepEqual(stands.map(({ side, number, leaves, step }) => [side, number, leaves, step?.name ?? null]), [
    ["left", 0, 1, null], ["right", 0, 3, null],
    ["left", 1, 2, "step 1"], ["left", 2, 4, "step 2"], ["right", 3, null, "step 3"], ["left", 4, null, "step 4"],
  ]);
});

test("a run of steps on one side leaves the other foot where it stood", (): void => {
  const { after } = footfallsOf(stepsOf("right", "right", "right", "left"));
  assert.deepEqual(after.map(({ left, right }) => [left.number, right.number]), [[0, 0], [0, 1], [0, 2], [0, 3], [4, 3]]);
});

test("without a step both feet stay where they stood", (): void => {
  const { stands, after } = footfallsOf([]);
  assert.deepEqual(stands.map(({ side, leaves }) => [side, leaves]), [["left", null], ["right", null]]);
  assert.equal(after.length, 1);
});

test("the authored steps are read once, however many there are", (): void => {
  const reads = (count: number): number => {
    let read = 0;
    footfallsOf(Array.from({ length: count }, (_, index) => ({
      get side(): AutoMovieBodySide {
        ++read;
        return index % 3 === 0 ? "left" : "right";
      },
    })));
    return read;
  };
  // A list that asked for the last or the next step of a foot again would grow by the square.
  assert.equal(reads(300), 10 * reads(30));
});
