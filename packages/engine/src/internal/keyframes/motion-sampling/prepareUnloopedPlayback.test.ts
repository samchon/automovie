import type { AutoMovieMotionSampleSide } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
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
});
