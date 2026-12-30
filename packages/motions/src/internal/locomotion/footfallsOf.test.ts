import type { AutoMovieBodySide } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { footfallsOf } from "./footfallsOf";

const stepsOf = (...sides: readonly AutoMovieBodySide[]) => sides.map((side, index) => ({
  side, step: `step ${index + 1}`, departure: `lift ${index + 1}`, landing: `down ${index + 1}`,
}));

test("each foot stands from its landing until its own next step, whoever steps between", (): void => {
  const { stands } = footfallsOf(stepsOf("left", "left", "right", "left"));
  assert.deepEqual(stands.map(({ side, from, to, step }) => [side, from, to, step]), [
    ["left", "begin", "lift 1", null], ["right", "begin", "lift 3", null],
    ["left", "down 1", "lift 2", "step 1"], ["left", "down 2", "lift 4", "step 2"],
    ["right", "down 3", null, "step 3"], ["left", "down 4", null, "step 4"],
  ]);
});

test("a run of steps on one side leaves the other foot where it stood", (): void => {
  const { after } = footfallsOf(stepsOf("right", "right", "right", "left"));
  assert.deepEqual(after.map(({ left, right }) => [left.from, right.from]), [
    ["begin", "begin"], ["begin", "down 1"], ["begin", "down 2"], ["begin", "down 3"], ["down 4", "down 3"],
  ]);
});

test("each foot stands at its authored mark until the named departure even when both beats coincide", () => {
  const { stands, after } = footfallsOf([
    { side: "right", step: "edge", departure: "tipped", landing: "touch" },
    { side: "right", step: "centre", departure: "touch", landing: "caught" },
  ]);
  assert.equal(after[1]!.right, stands[2]);
  assert.equal(after[1]!.right.from, "touch");
  assert.equal(after[1]!.right.to, "touch");
  assert.equal(after[2]!.right.from, "caught");
  assert.equal(after[2]!.right.to, null);
  assert.equal(after[2]!.left, after[0]!.left);
  assert.equal(after[2]!.left.to, null);
});

test("without a step both feet stay where they stood", (): void => {
  const { stands, after } = footfallsOf([]);
  assert.deepEqual(stands.map(({ side, to }) => [side, to]), [["left", null], ["right", null]]);
  assert.equal(after.length, 1);
});

test("the authored steps are read once, however many there are", (): void => {
  const reads = (count: number): number => {
    let read = 0;
    footfallsOf(Array.from({ length: count }, (_, index) => ({
      step: index, departure: "off" + index, landing: "on" + index,
      get side(): AutoMovieBodySide {
        ++read;
        return index % 3 === 0 ? "left" : "right";
      },
    })));
    return read;
  };
  // A list that asked for the last or the next step of a foot again would grow by the square.
  assert.equal(reads(30), 30);
  assert.equal(reads(300), 300);
});
