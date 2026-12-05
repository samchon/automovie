import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { prepareBaseballClock } from "./prepareBaseballClock";

test("scales the set and recovery separately from the held baseball position", () => {
  const manner: IAutoMovieMotionManner.IModifiers = {
    tempo: 0.5,
    hold: 1.4,
    extent: 1,
    curvature: 0,
    bend: 0,
    step: 1,
    swing: 1,
  };
  const clock: IAutoMovieMotionClock = prepareBaseballClock(0.65, manner);
  for (const [name, seconds] of [
    ["end", 1.86],
    ["ready", 0.4],
    ["relax", 1.46],
    ["stroke", 0.55],
  ] as const)
    assert.ok(Math.abs(clock.time(name) - seconds) < 1e-12, name);
});
