import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { evaluateStagedCurve } from "../internal/test/evaluateStagedCurve";
import { AutoMovieKinematicsPathPlaying } from "./AutoMovieKinematicsPathPlaying";

describe("A way over time", (): void => {
  const smooth: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times: Float64Array.of(0, 2), coefficients: Float64Array.of(0, 0, 3 / 4, -1 / 4) };
  const play = (place: IAutoMovieStagedCurve): AutoMovieKinematicsPathPlaying.IPlayed =>
    acceptStaged(AutoMovieKinematicsPathPlaying.play({ place, attitude: null, progress: smooth, begin: 5, tolerance: { distance: 1e-3, angle: 0.1, time: 1e-3 } }));

  test("every second lies within the tolerance of the way", (): void => {
    const ways: readonly IAutoMovieStagedCurve[] = [
      { kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 4, 0, 0, 0, 0, 0, 0, 1, -2, 0, 0) },
      { kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 2, 3, -1, 0, 0, 1, 0, 0, 5, -4, 2) },
    ];
    for (const way of ways) {
      const { place, error } = play(way);
      assert.ok(error.distance <= 1e-3);
      for (let step = 0; step <= 200; step += 1) {
        const u: number = step / 100;
        const expected = evaluateStagedCurve(way, evaluateStagedCurve(smooth, u)[0] ?? 0);
        const actual = evaluateStagedCurve(place, 5 + u);
        assert.ok(Math.hypot(...expected.map((value, axis) => value - (actual[axis] ?? Infinity))) <= 1e-3 + 1e-9);
      }
    }
  });
});
