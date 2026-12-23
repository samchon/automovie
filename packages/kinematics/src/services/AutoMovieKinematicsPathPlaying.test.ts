import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { evaluateStagedCurve } from "../internal/test/evaluateStagedCurve";
import { AutoMovieKinematicsPathPlaying } from "./AutoMovieKinematicsPathPlaying";

describe("A way over time", (): void => {
  const smooth: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times: Float64Array.of(0, 2), coefficients: Float64Array.of(0, 0, 3 / 4, -1 / 4) };
  const play = (place: IAutoMovieStagedCurve, turned: Partial<AutoMovieKinematicsPathPlaying.IProps> = {}): AutoMovieKinematicsPathPlaying.IPlayed =>
    acceptStaged(AutoMovieKinematicsPathPlaying.play({ place, attitude: null, heading: null, bank: null, ...turned, progress: smooth, begin: 5, tolerance: { distance: 1e-3, angle: 0.1, time: 1e-3 } }));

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

  const straight: IAutoMovieStagedCurve = { kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 6, 0, 0) };
  const upright: IAutoMovieStagedCurve = { kind: "attitude", width: 4, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) };
  const angle = (degrees: number): IAutoMovieStagedCurve => ({ kind: "scalar", width: 1, times: Float64Array.of(0, 2), coefficients: Float64Array.of(0, degrees / 2, 0, 0) });

  test("a heading turns the frame and leaves the way", (): void => {
    const { place, attitude, roll } = play(straight, { attitude: upright, heading: angle(90) });
    const read = evaluateStagedCurve(attitude, 7);
    const length: number = Math.hypot(...read);
    [0, Math.SQRT1_2, 0, Math.SQRT1_2].forEach((value, index) => assert.ok(Math.abs((read[index] ?? 0) / length - value) < 1e-3));
    assert.ok(Math.abs((evaluateStagedCurve(place, 7)[2] ?? 0) - 6) < 1e-3);
    assert.equal(roll, null);
  });

  test("a balanced lean is none on a straight way, and a stated one tells how fast it rolls", (): void => {
    const { attitude, roll } = play(straight, { attitude: upright, bank: { type: "balanced", fall: 9.80665 } });
    assert.ok(Math.abs(evaluateStagedCurve(attitude, 6)[2] ?? 1) < 1e-6 && Math.abs(roll ?? 1) < 1e-6);
    assert.ok(Math.abs((play(straight, { attitude: upright, bank: angle(20) }).roll ?? 0) - 10) < 0.05);
  });
});
