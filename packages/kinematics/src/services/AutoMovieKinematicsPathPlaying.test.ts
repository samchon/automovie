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

describe("Ways of any size over time", (): void => {
  type Curve = IAutoMovieStagedCurve;

  /** Reproducible numbers from -1 to 1. */
  const draw = (seed: number): (() => number) => {
    let state = seed;
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 2 ** 31 - 1;
    };
  };
  /** A curve through values with slopes, over even knots from 0 to `end`. */
  const through = (kind: Curve["kind"], values: readonly (readonly number[])[], slopes: readonly (readonly number[])[], end: number): Curve => {
    const count = values.length - 1;
    const length = end / count;
    return {
      kind, width: kind === "place" ? 3 : kind === "scalar" ? 1 : 4, times: Float64Array.from({ length: count + 1 }, (_, index) => index * length),
      coefficients: Float64Array.from(values.slice(0, -1).flatMap((from, piece) => from.flatMap((value, c) => {
        const [to = 0, before = 0, after = 0] = [values[piece + 1]?.[c], slopes[piece]?.[c], slopes[piece + 1]?.[c]];
        const mean = (to - value) / length;
        return [value, before, (3 * mean - 2 * before - after) / length, (before + after - 2 * mean) / length ** 2];
      }))),
    };
  };
  const list = <Value>(count: number, make: (index: number) => Value): readonly Value[] => Array.from({ length: count }, (_, index) => make(index));
  /** A progress that never falls, from 0 to 1 in 3 seconds. */
  const pace = (random: () => number): Curve => {
    const steps = list(5, () => 0.2 + Math.abs(random()));
    const total = steps.reduce((sum, step) => sum + step, 0);
    const values = list(6, (index) => [steps.slice(0, index).reduce((sum, step) => sum + step, 0) / total]);
    return through("scalar", values, list(6, (index) => [(index === 0 || index === 5 ? 0 : Math.min(steps[index] ?? 0, steps[index - 1] ?? 0) / total) / 0.6]), 3);
  };
  const ask = (place: Curve, progress: Curve, distance: number, attitude: Curve | null = null, angle: number = 0.5): AutoMovieKinematicsPathPlaying.IProps =>
    ({ place, attitude, heading: null, bank: null, progress, begin: 2, tolerance: { distance, angle, time: 1e-3 } });
  const play = (...props: Parameters<typeof ask>): AutoMovieKinematicsPathPlaying.IPlayed => acceptStaged(AutoMovieKinematicsPathPlaying.play(ask(...props)));
  const even: Curve = { kind: "scalar", width: 1, times: Float64Array.of(0, 4), coefficients: Float64Array.of(0, 0.25, 0, 0) };

  test("no second is off by more than the told error, and that is within the tolerance", (): void => {
    const random = draw(5);
    for (let index = 0; index < 60; index += 1) {
      const place = through("place", list(5, () => [5 * random(), 5 * random(), 5 * random()]), list(5, () => [9 * random(), 9 * random(), 9 * random()]), 1);
      const turning = list(3, () => [random(), random(), random(), 2 + random()]).map((one) => one.map((value) => value / Math.hypot(...one)));
      const attitude = through("attitude", turning, list(3, () => [random(), random(), random(), random()]), 1);
      const progress = pace(random);
      const tolerance = 10 ** (2 * random() - 3);
      const played = play(place, progress, tolerance, attitude, 100 * tolerance);
      assert.ok(played.attitude && played.error.distance <= tolerance && played.error.angle <= 100 * tolerance);
      for (let step = 0; step <= 200; step += 1) {
        const second = (3 * step) / 200;
        const at = evaluateStagedCurve(progress, second)[0] ?? Number.NaN;
        const [wanted, met] = [evaluateStagedCurve(place, at), evaluateStagedCurve(played.place, 2 + second)];
        assert.ok(Math.hypot(...wanted.map((value, c) => value - (met[c] ?? Number.NaN))) <= played.error.distance + 1e-12);
        const [turn, seen] = [evaluateStagedCurve(attitude, at), evaluateStagedCurve(played.attitude, 2 + second)];
        const cosine = turn.reduce((sum, value, c) => sum + value * (seen[c] ?? Number.NaN), 0) / Math.hypot(...turn) / Math.hypot(...seen);
        assert.ok((Math.sqrt(Math.max(0, 1 - cosine ** 2)) * 360) / Math.PI <= played.error.angle * 1.001 + 1e-6);
      }
    }
  });

  test("a way with an even progress and a straight one are met by their own pieces", (): void => {
    const random = draw(8);
    const bent = through("place", list(4, () => [random(), random(), random()]), list(4, () => [random(), random(), random()]), 1);
    const same = play(bent, even, 1e-6);
    assert.equal(same.place.times.length, 4);
    assert.ok(same.error.distance < 1e-15);
    const line = through("place", [[0, 1, 2], [3, 5, 8]], [[3, 4, 6], [3, 4, 6]], 1);
    const straight = play(line, pace(random), 1e-6);
    assert.equal(straight.place.times.length, 6);
    assert.ok(straight.error.distance < 1e-15);
  });

  test("a progress that stands still keeps one place", (): void => {
    const random = draw(13);
    const bent = through("place", list(3, () => [random(), random(), random()]), list(3, () => [random(), random(), random()]), 1);
    // To the inner knot of the way in 1 s, 1 s of rest there, and on.
    const progress = through("scalar", [[0], [0.5], [0.5], [1]], [[0], [0], [0], [0]], 3);
    const { place } = play(bent, progress, 1e-3);
    for (const second of [3, 3.4, 4]) assert.deepEqual(evaluateStagedCurve(place, second), evaluateStagedCurve(bent, 0.5));
    for (let index = 1; index < place.times.length; index += 1) assert.ok((place.times[index] ?? 0) - (place.times[index - 1] ?? 0) > 0.01);
  });

  test("lengths a thousand times smaller or greater take the same pieces", (): void => {
    const [small, plain, great] = [1e-3, 1, 1e3].map((size) => {
      const random = draw(21);
      const value = (): number[] => [size * random(), size * random(), size * random()];
      return play(through("place", list(5, value), list(5, value), 1), pace(random), 1e-3 * size).place.times.length;
    });
    assert.ok(small === plain && plain === great && (plain ?? 0) > 9);
  });

  test("a tolerance of 0, one that no motion has and a progress past the end are refused", (): void => {
    const random = draw(2);
    const bent = through("place", list(3, () => [random(), random(), random()]), list(3, () => [9, -9, 9]), 1);
    const far: Curve = { ...even, coefficients: Float64Array.of(0, 0.3, 0, 0) };
    for (const [props, kind] of [
      [ask(bent, pace(random), 0), "range"], [ask(bent, pace(random), 1e-26), "range"], [ask(bent, far, 1e-3), "conflict"],
      [{ ...ask(bent, even, 1e-3), heading: even }, "conflict"],
    ] as const) {
      const answer = AutoMovieKinematicsPathPlaying.play(props);
      assert.equal(answer.success ? "" : answer.errors[0]?.kind, kind);
    }
  });
});
