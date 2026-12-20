import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieMotionSampleSide } from "@automovie/interface";

import { prepareUnloopedPlayback } from "./prepareUnloopedPlayback";

const project = (time: number, side: AutoMovieMotionSampleSide, rate: number | undefined): string =>
  `${time} ${side} ${rate}`;

describe("prepareUnloopedPlayback", () => {
  // Source [0, 4] placed at 10 s with scale 2: parent [10, 18] at rate 1/2.
  const bind = prepareUnloopedPlayback(0, 4, 10, 18, 10, 0.5, project);

  test("maps the interior linearly and holds each end outside the window", () => {
    const read = bind("after");
    assert.equal(read(14), "2 after 0.5");
    assert.equal(read(9), "0 after 0");
    assert.equal(read(19), "4 before 0");
  });

  test("reads an end inward from its own side and held from the other", () => {
    assert.equal(bind("after")(10), "0 after 0.5");
    assert.equal(bind("before")(10), "0 after 0");
    assert.equal(bind("before")(18), "4 before 0.5");
    assert.equal(bind("after")(18), "4 before 0");
    assert.equal(bind("both")(10), "0 after undefined");
  });

  test("swaps source sides on a reversed clock", () => {
    // Scale -2 from 10 s: source 4 at 2 s back to source 0 at 10 s.
    const read = prepareUnloopedPlayback(4, 0, 2, 10, 10, -0.5, project)("after");
    assert.equal(read(2), "4 before -0.5");
    assert.equal(read(6), "2 before -0.5");
  });

  test("reads a point source as one held instant", () => {
    const read = prepareUnloopedPlayback(3, 3, 5, 5, 2, 1, project)("after");
    assert.equal(read(-1), "3 both 0");
    assert.equal(read(5), "3 both 0");
  });

  test("keeps the inward limit when a strict interior inverse rounds past either end", () => {
    // Each query is one representable parent second inside the projected leg.
    // The lower source endpoint is approached from above in both directions.
    for (const [from, to, offset, scale, second, expected, approach] of [
      [0.1, 0.2, -0.9, 9, Number.MIN_VALUE, 0.1, "after"],
      [0, 0.7, 0.3, 0.8571428571428573, 0.9, 0.7, "before"],
      [0.7, 0, 0.4, -0.42857142857142866, 0.09999999999999999, 0.7, "before"],
      [0.3, 0.2, 0.9000000000000001, -3.0000000000000004, 0.3, 0.2, "after"],
    ] as const) {
      const first = offset + scale * from;
      const last = offset + scale * to;
      assert.ok(first < second && second < last);
      const read = prepareUnloopedPlayback(from, to, first, last, offset, 1 / scale, project);
      for (const side of ["before", "after", "both"] as const)
        assert.equal(read(side)(second), `${expected} ${approach} ${1 / scale}`);
    }
  });

  test("distinguishes an interior rounded endpoint from the adjacent hold", () => {
    const read = prepareUnloopedPlayback(0, 1, 0, 2, 0, 0.5, project)("before");
    assert.equal(read(0), "0 after 0");
    assert.equal(read(Number.MIN_VALUE), "0 after 0.5");
    assert.equal(read(1), "0.5 before 0.5");
  });

  test("pins explicitly paired parent endpoints even when the affine image falls short", () => {
    // The reconstructed endpoint is one binary64 step short of the binding.
    const scale = 1.9 / 0.1;
    assert.ok(scale * 0.1 < 1.9);
    const rate = 1 / scale;
    const forward = prepareUnloopedPlayback(0, 0.1, 0, 1.9, 0, rate, project);
    const reverse = prepareUnloopedPlayback(0.1, 0, 0, 1.9, 1.9, -rate, project);
    assert.equal(forward("after")(0), `0 after ${rate}`);
    assert.equal(forward("before")(1.9), `0.1 before ${rate}`);
    assert.equal(reverse("after")(0), `0.1 before ${-rate}`);
    assert.equal(reverse("before")(1.9), `0 after ${-rate}`);
    assert.equal(forward("after")(1.9), "0.1 before 0");
    assert.equal(reverse("after")(1.9), "0 after 0");
  });
});
