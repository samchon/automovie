import type { AutoMovieMotionSampleSide } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { preparePeriodicPlayback } from "./preparePeriodicPlayback";

const project = (time: number, side: AutoMovieMotionSampleSide, rate: number | undefined): string =>
  `${time} ${side} ${rate}`;
const seam = (leg: number): number => 2 * leg;
const legAt = (t: number): number => Math.floor(t / 2);

describe("preparePeriodicPlayback", () => {
  // Source [0, 2] at unit rate, its first leg on parent [0, 2].
  const repeat = preparePeriodicPlayback(0, 2, 1, 2, false, 0, 2, seam, legAt, project);
  const mirror = preparePeriodicPlayback(0, 2, 1, 2, true, 0, 2, seam, legAt, project);

  test("wraps every leg of a repeat onto the source", () => {
    const read = repeat("after");
    assert.equal(read(1), "1 after 1");
    assert.equal(read(3), "1 after 1");
    assert.equal(read(-1), "1 after 1");
    // A seam starts the next leg after it and ends this one before it.
    assert.equal(read(2), "0 after 1");
    assert.equal(repeat("before")(2), "2 before 1");
    assert.equal(repeat("before")(4), "2 before 1");
    assert.equal(repeat("both")(0), "0 after undefined");
  });

  test("plays the odd legs of a mirror backward", () => {
    const after = mirror("after");
    assert.equal(after(3), "1 before -1");
    assert.equal(after(2), "2 before -1");
    assert.equal(after(4), "0 after 1");
    const before = mirror("before");
    assert.equal(before(2), "2 before 1");
    assert.equal(before(4), "0 after -1");
  });

  test("falls back to the period where the leg reader misses the second", () => {
    const read = preparePeriodicPlayback(0, 2, 1, 2, true, 0, 2, seam, () => 0, project)("after");
    // 5 s is 1 s into the third leg, which runs forward.
    assert.equal(read(5), "1 after 1");
    assert.equal(read(7), "1 before -1");
  });
});
