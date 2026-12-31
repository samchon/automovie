import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagedCurve, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { evaluateStagedCurve } from "../internal/test/evaluateStagedCurve";
import { AutoMovieKinematicsPathLaying } from "./AutoMovieKinematicsPathLaying";
import { AutoMovieKinematicsPathPlaying } from "./AutoMovieKinematicsPathPlaying";

/** Reproducible numbers from -1 to 1. */
const draw = (seed: number): (() => number) => {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 31 - 1;
  };
};

describe("A way over time", (): void => {
  const smooth: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times: Float64Array.of(0, 2), coefficients: Float64Array.of(0, 0, 3 / 4, -1 / 4) };
  const play = (place: IAutoMovieStagedCurve, turned: Partial<AutoMovieKinematicsPathPlaying.IProps> = {}): AutoMovieKinematicsPathPlaying.IPlayed =>
    acceptStaged(AutoMovieKinematicsPathPlaying.play({ place, attitude: null, heading: null, bank: null, balance: null, ...turned, progress: smooth, begin: 5, tolerance: { distance: 1e-3, angle: 0.1, time: 1e-3 } }));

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

  test("a heading uses the middle of a piece at rest at both ends", () => {
    const way = { ...straight, coefficients: Float64Array.of(0, 0, 3, -2, 0, 0, 0, 0, 0, 0, 0, 0) };
    const { attitude } = play(way, { attitude: upright, heading: angle(30) });
    const [, y, , w] = evaluateStagedCurve(attitude, 7);
    assert.ok(Math.abs(2 * AutoMovieGeometryMath.atan2(y!, w!) - Math.PI / 6) < 1e-6);
  });

  test("the staging clock reports an erased or rounded journey beside the curve", () => {
    const begin = 1099511627776;
    const step = 1 / 4096;
    for (const span of [step / 4, 3 * step / 4, step]) {
      const answer = AutoMovieKinematicsPathPlaying.play({
        place: straight, attitude: null, heading: null, bank: null, balance: null,
        progress: { ...smooth, times: Float64Array.of(0, span), coefficients: Float64Array.of(0, 1 / span, 0, 0) },
        begin, tolerance: { distance: 1e-3, angle: 0.1, time: 1e-3 },
      });
      assert.equal(answer.success, span === step);
      if (!answer.success) assert.equal(answer.errors[0]!.kind, "range");
      const { place, error } = answer.value;
      assert.ok(place.times.length >= 2 && place.times[1]! > place.times[0]!);
      const reached = evaluateStagedCurve(place, begin + span)[2]!;
      assert.ok(Math.abs(reached - 6) <= error.distance + 1e-12);
    }
    const overflow = AutoMovieKinematicsPathPlaying.play({
      place: straight, attitude: null, heading: null, bank: null, balance: null,
      progress: { ...smooth, times: Float64Array.of(0, Number.MAX_VALUE), coefficients: Float64Array.of(0, 1 / Number.MAX_VALUE, 0, 0) },
      begin: Number.MAX_VALUE, tolerance: { distance: 1e-3, angle: 0.1, time: 1e-3 },
    });
    assert.ok(!overflow.success);
    assert.equal(overflow.errors[0]!.kind, "range");
    const { times } = overflow.value.place;
    assert.ok(times[0]! < times[1]! && times[1] === Number.MAX_VALUE);
  });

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
    ({ place, attitude, heading: null, bank: null, balance: null, progress, begin: 2, tolerance: { distance, angle, time: 1e-3 } });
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

  test("an attitude turns by half a turn in one piece, and one that passes through 0 turns the shorter way", (): void => {
    const still = [0, 0, 0, 0];
    const place = through("place", [[0, 0, 0], [0, 0, 1]], [[0, 0, 1], [0, 0, 1]], 1);
    const about = through("attitude", [[0, 0, 0, 1], [0, 1, 0, 0]], [still, still], 1);
    const half = play(place, even, 1e-3, about);
    assert.ok(half.attitude);
    for (const second of [0, 1, 2, 3, 4]) {
      const [wanted, met] = [evaluateStagedCurve(about, second / 4), evaluateStagedCurve(half.attitude, 2 + second)];
      const cosine = wanted.reduce((sum, value, c) => sum + value * (met[c] ?? Number.NaN), 0) / Math.hypot(...wanted) / Math.hypot(...met);
      assert.ok(Math.abs(cosine) > 1 - 1e-4);
    }
    // The second key is the first attitude with the other sign, and the third one is turned a little.
    const turned = [0, Math.sin(0.1), 0, Math.cos(0.1)];
    const crossing = through("attitude", [[0, 0, 0, 1], [0, 0, 0, -1], turned.map((one) => -one)], [still, still, still], 1);
    const answer = AutoMovieKinematicsPathPlaying.play(ask(place, even, 1e-3, crossing));
    assert.deepEqual(answer.success ? [] : answer.errors.map(({ kind }) => kind), ["conflict"]);
    for (const [second, wanted] of [[0, [0, 0, 0, 1]], [1, [0, 0, 0, 1]], [2, [0, 0, 0, 1]], [4, turned]] as const) {
      const met = evaluateStagedCurve(answer.value?.attitude ?? null, 2 + second);
      const length = Math.hypot(...met);
      wanted.forEach((value, c) => assert.ok(Math.abs((met[c] ?? Number.NaN) / length - value) < 1e-6));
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

  test("a tolerance of 0, one that no motion has and a progress past the end are told beside the way", (): void => {
    const random = draw(2);
    const bent = through("place", list(3, () => [random(), random(), random()]), list(3, () => [9, -9, 9]), 1);
    const far: Curve = { ...even, coefficients: Float64Array.of(0, 0.3, 0, 0) };
    for (const [props, kind] of [
      [ask(bent, pace(random), 0), "range"], [ask(bent, pace(random), 1e-26), "range"], [ask(bent, far, 1e-3), "conflict"],
      [{ ...ask(bent, even, 1e-3), heading: even }, "conflict"],
    ] as const) {
      const answer = AutoMovieKinematicsPathPlaying.play(props);
      assert.equal(answer.success ? "" : answer.errors[0]?.kind, kind);
      const { place, error } = answer.value ?? assert.fail("Nothing is played.");
      assert.ok(place.coefficients.every(Number.isFinite) && error.distance < 1e-3);
      for (const share of [0, 0.3, 0.9]) {
        const at = Math.min(1, evaluateStagedCurve(props.progress, share * (props.progress.times.at(-1) ?? 0))[0] ?? Number.NaN);
        const [wanted, met] = [evaluateStagedCurve(bent, at), evaluateStagedCurve(place, 2 + share * (props.progress.times.at(-1) ?? 0))];
        assert.ok(Math.hypot(...wanted.map((value, c) => value - (met[c] ?? Number.NaN))) <= error.distance + 1e-12);
      }
    }
    // It comes to the end of the way after 1 / 0.3 s and rests there.
    const rested = AutoMovieKinematicsPathPlaying.play(ask(bent, far, 1e-3)).value?.place ?? assert.fail("Nothing is played.");
    for (const second of [2 + 1 / 0.3 + 0.01, 5.8, 6]) assert.deepEqual(evaluateStagedCurve(rested, second, 1), [0, 0, 0]);
  });
});

describe("A frame that leans and faces aside on its way", (): void => {
  type Curve = IAutoMovieStagedCurve;
  type Course = AutoMovieKinematicsPathLaying.ICourse["course"];
  type Legs = Extract<Course, { readonly type: "route" }>["pieces"];
  type Vector = readonly [x: number, y: number, z: number];
  const FALL: number = 9.81;
  const TOLERANCE = { distance: 0.005, angle: 0.5, time: 1e-3 } as const;
  const attitude: Course["attitude"] = { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } };
  const ride = (course: Course, along: IAutoMovieVector3 | null = { x: 0, y: 0, z: 1 }): AutoMovieKinematicsPathLaying.ILaid => acceptStaged(AutoMovieKinematicsPathLaying.lay({
    tolerance: TOLERANCE,
    way: {
      type: "course", course, seconds: null, keys: null, surface: null, solid: null, heights: null,
      start: { at: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, along, bend: null, rate: null },
    },
  }));
  const route = (pieces: Legs): AutoMovieKinematicsPathLaying.ILaid => ride({ type: "route", frame: { type: "world" }, in: { type: "world" }, attitude, pieces });
  /** An even progress over some seconds, or one that rests at each of these parameters. */
  const even = (seconds: number): Curve => ({ kind: "scalar", width: 1, times: Float64Array.of(0, seconds), coefficients: Float64Array.of(0, 1 / seconds, 0, 0) });
  const resting = (seconds: number, stops: readonly number[]): Curve => ({
    kind: "scalar", width: 1, times: Float64Array.from(stops, (_, index) => index * seconds),
    coefficients: Float64Array.from(stops.slice(1).flatMap((to, index) => {
      const way: number = to - (stops[index] ?? 0);
      return [stops[index] ?? 0, 0, (3 * way) / seconds ** 2, (-2 * way) / seconds ** 3];
    })),
  });
  const steady = (degrees: number, seconds: number): Curve => ({ kind: "scalar", width: 1, times: Float64Array.of(0, seconds), coefficients: Float64Array.of(degrees, 0, 0, 0) });
  const balanced = { type: "balanced", fall: FALL } as const;
  /** The attitude of the axes of the way. */
  const steadyTurn: Curve = { kind: "attitude", width: 4, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) };
  const play = (laid: AutoMovieKinematicsPathLaying.ILaid, progress: Curve, more: Partial<AutoMovieKinematicsPathPlaying.IProps>): AutoMovieKinematicsPathPlaying.IPlayed =>
    acceptStaged(AutoMovieKinematicsPathPlaying.play({ place: laid.place, attitude: laid.attitude, heading: null, bank: null, balance: null, progress, begin: 0, tolerance: TOLERANCE, ...more }));
  /** An axis of the frame in space, by the matrix of its quaternion. */
  const axisOf = (curve: Curve | null, second: number, axis: 0 | 1 | 2): Vector => {
    const [x = 0, y = 0, z = 0, w = 0] = evaluateStagedCurve(curve, second);
    const size: number = x * x + y * y + z * z + w * w;
    const columns: readonly Vector[] = [
      [w * w + x * x - y * y - z * z, 2 * (x * y + w * z), 2 * (x * z - w * y)],
      [2 * (x * y - w * z), w * w - x * x + y * y - z * z, 2 * (y * z + w * x)],
      [2 * (x * z + w * y), 2 * (y * z - w * x), w * w - x * x - y * y + z * z],
    ];
    const [a, b, c] = columns[axis] ?? assert.fail();
    return [a / size, b / size, c / size];
  };
  const dot = (a: readonly number[], b: readonly number[]): number => a.reduce((sum, one, index) => sum + one * (b[index] ?? Number.NaN), 0);
  const DEGREES: number = 180 / Math.PI;
  /** Degrees by which weight and turning press aside of the support, from the place over time alone. */
  const aside = (laid: AutoMovieKinematicsPathLaying.ILaid, progress: Curve, turned: Curve | null, second: number, slip: number = 0): number => {
    const [at = 0, speed = 0, gain = 0] = ([0, 1, 2] as const).map((order) => evaluateStagedCurve(progress, second, order)[0] ?? 0);
    const [first, bend] = [evaluateStagedCurve(laid.place, at, 1), evaluateStagedCurve(laid.place, at, 2)];
    const pull: readonly number[] = first.map((one, c) => one * gain + (bend[c] ?? 0) * speed * speed + (c === 1 ? FALL : 0));
    // Across the direction of travel, which a frame that faces aside does not have as its axis.
    const [left, ahead] = [axisOf(turned, second, 0), axisOf(turned, second, 2)];
    const [cosine, sine] = [Math.cos(slip / DEGREES), Math.sin(slip / DEGREES)];
    const across: readonly number[] = left.map((one, c) => one * cosine + (ahead[c] ?? 0) * sine);
    return Math.asin(dot(across, pull) / Math.hypot(...pull)) * DEGREES;
  };

  test("60 m/s on 500 m lean by 36.3 degrees to the inside, and the lean grows without a jump", (): void => {
    const laid = route([{ kind: "straight", length: 600 }, { kind: "turn", radius: 500, angle: 90 }, { kind: "straight", length: 600 }]);
    const seconds: number = laid.length / 60;
    const { attitude: turned, roll, error } = play(laid, even(seconds), { bank: balanced });
    assert.ok(error.angle <= TOLERANCE.angle);
    const [left] = axisOf(turned, seconds / 2, 0).slice(1);
    assert.ok(Math.abs(Math.asin(-(left ?? 0)) * DEGREES - Math.atan(3600 / 500 / FALL) * DEGREES) <= TOLERANCE.angle);
    let before: number = 0;
    for (let step = 0; step <= 4000; step += 1) {
      const lean: number = Math.asin(-(axisOf(turned, (seconds * step) / 4000, 0)[1])) * DEGREES;
      assert.ok(Math.abs(lean - before) <= ((roll ?? 0) * seconds) / 4000 + 2 * TOLERANCE.angle);
      before = lean;
    }
    assert.ok(Math.abs(before) <= TOLERANCE.angle);
  });

  test("weight and turning press straight into the support on every level way, also backward and from rest", (): void => {
    const levels: readonly (readonly [laid: AutoMovieKinematicsPathLaying.ILaid, progress: Curve])[] = [
      ...[2, 9, 40].map((radius) => {
        const laid = route([{ kind: "straight", length: radius }, { kind: "turn", radius, angle: 100 }, { kind: "turn", radius: 1.5 * radius, angle: -70 }]);
        return [laid, resting(laid.length / Math.sqrt(3 * radius), [0, 1])] as const;
      }),
      ((): readonly [AutoMovieKinematicsPathLaying.ILaid, Curve] => {
        const laid = route([{ kind: "turn", radius: 6, angle: 80 }, { kind: "turn", radius: 5, angle: 60, reverse: true }]);
        return [laid, resting(4, [0, laid.corners[0] ?? assert.fail(), 1])];
      })(),
    ];
    for (const [laid, progress] of levels) {
      const { attitude: turned, error } = play(laid, progress, { bank: balanced });
      assert.ok(error.angle <= TOLERANCE.angle);
      const seconds: number = progress.times.at(-1) ?? 0;
      for (let step = 1; step < 300; step += 1) assert.ok(Math.abs(aside(laid, progress, turned, (seconds * step) / 300)) <= 1.5 * TOLERANCE.angle);
    }
  });

  test("a way that starts from rest in its own shape leans as well", (): void => {
    const points = [[0, 4], [3, 7], [9, 8]].map(([x = 0, z = 0]) => ({ place: { x, y: 0, z } }));
    // Laid over time, so the way itself rests at its ends and the progress is even.
    const laid = acceptStaged(AutoMovieKinematicsPathLaying.lay({
      tolerance: TOLERANCE,
      way: {
        type: "course", seconds: Float64Array.of(1.5, 3, 4.5), keys: null, surface: null, solid: null, heights: null, course: { type: "points", frame: { type: "world" }, in: { type: "world" }, attitude, points },
        start: { at: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, along: null, bend: null, rate: null },
      },
    }));
    const progress = even(4.5);
    const { attitude: turned } = play(laid, progress, { bank: balanced });
    for (let step = 1; step < 300; step += 1) assert.ok(Math.abs(aside(laid, progress, turned, (4.5 * step) / 300)) <= 1.5 * TOLERANCE.angle);
    assert.ok(Math.abs(axisOf(turned, 0, 0)[1]) < 1e-3);
  });

  test("a frame that faces aside leans about its way and not about itself", (): void => {
    const laid = route([{ kind: "straight", length: 20 }, { kind: "turn", radius: 20, angle: 90 }]);
    const progress = even(laid.length / 12);
    const second: number = 0.8 * (laid.length / 12);
    const plain = play(laid, progress, { bank: balanced }).attitude;
    const facing = play(laid, progress, { bank: balanced, heading: steady(30, laid.length / 12) }).attitude;
    // The upright axis is the same, and the frame is turned by 30 degrees to the left about it.
    assert.ok(Math.acos(Math.min(1, dot(axisOf(plain, second, 1), axisOf(facing, second, 1)))) * DEGREES <= 2 * TOLERANCE.angle);
    assert.ok(Math.abs(Math.acos(dot(axisOf(plain, second, 2), axisOf(facing, second, 2))) * DEGREES - 30) <= 2 * TOLERANCE.angle);
    assert.ok(dot(axisOf(plain, second, 0), axisOf(facing, second, 2)) > 0);
    assert.ok(Math.abs(aside(laid, progress, facing, second, 30)) <= 2 * TOLERANCE.angle);
  });

  test("a stated heading and bank follow their formula within the told error", (): void => {
    const laid = route([{ kind: "turn", radius: 8, angle: 120 }]);
    const progress = resting(3, [0, 1]);
    const [heading, bank]: readonly Curve[] = [
      { kind: "scalar", width: 1, times: Float64Array.of(0, 1, 3), coefficients: Float64Array.of(0, 0, 60, -20, 40, 60, -30, 0) },
      { kind: "scalar", width: 1, times: Float64Array.of(0, 3), coefficients: Float64Array.of(-10, 20, -5, 1) },
    ];
    const { attitude: turned, error, roll } = play(laid, progress, { heading: heading ?? null, bank: bank ?? null });
    assert.ok(error.angle <= TOLERANCE.angle);
    for (let step = 0; step <= 300; step += 1) {
      const second: number = step / 100;
      const [h = 0, b = 0] = [heading, bank].map((one) => (evaluateStagedCurve(one, second)[0] ?? 0) / DEGREES / 2);
      const [x = 0, y = 0, z = 0, w = 0] = evaluateStagedCurve(laid.attitude, evaluateStagedCurve(progress, second)[0] ?? 0);
      // The frame of the way, then the heading about its y, then the bank about its z.
      const headed: readonly number[] = [x * Math.cos(h) - z * Math.sin(h), y * Math.cos(h) + w * Math.sin(h), z * Math.cos(h) + x * Math.sin(h), w * Math.cos(h) - y * Math.sin(h)];
      const [i = 0, j = 0, k = 0, r = 0] = headed;
      const wanted: readonly number[] = [i * Math.cos(b) + j * Math.sin(b), j * Math.cos(b) - i * Math.sin(b), k * Math.cos(b) + r * Math.sin(b), r * Math.cos(b) - k * Math.sin(b)];
      const met = evaluateStagedCurve(turned, second);
      const cosine: number = dot(wanted, met) / Math.hypot(...wanted) / Math.hypot(...met);
      assert.ok(2 * Math.acos(Math.min(1, Math.abs(cosine))) * DEGREES <= error.angle * 1.001 + 1e-5);
    }
    // The bank turns fastest at its begin: 20 - 10 t + 3 t², which is 20 there, 11.7 at the least and 17 at the end.
    assert.ok(Math.abs((roll ?? 0) - 20) < 1e-9);
  });

  test("a progress and a way that come again are played once for each pass", (): void => {
    const step: Curve = { kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 0, 0.75, -0.5), repeats: { count: 4, rise: Float64Array.of(0.25) } };
    const laid = route([{ kind: "turn", radius: 4, angle: 90 }]);
    const { place } = play(laid, step, {});
    for (let pass = 1; pass <= 4; pass += 1) {
      const [wanted, met] = [evaluateStagedCurve(laid.place, 0.25 * pass), evaluateStagedCurve(place, pass)];
      assert.ok(Math.hypot(...wanted.map((one, c) => one - (met[c] ?? Number.NaN))) < 1e-9);
      assert.ok(Math.hypot(...evaluateStagedCurve(place, pass, 1)) < 1e-9);
    }
    const line: Curve = {
      kind: "place", width: 3, times: Float64Array.of(0, 0.5), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0), repeats: { count: 2, rise: Float64Array.of(0, 0, 1) },
    };
    assert.ok(Math.abs((evaluateStagedCurve(play({ ...laid, place: line, attitude: null }, even(2), {}).place, 1.5)[2] ?? 0) - 1.5) < 1e-12);
  });

  test("a lean on a way that jumps in its bend is taken half before it and half behind, and one straight up is told", (): void => {
    const laid = route([{ kind: "straight", length: 5 }]);
    const kink: Curve = {
      kind: "place", width: 3, times: Float64Array.of(0, 0.5, 1),
      coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 10, 0, 0, 0, 0, 20, 0, 0, 0, 0, 0, 5, 10, 0, 0),
    };
    const upward: Curve = { ...kink, coefficients: Float64Array.of(0, 0, 0, 0, 0, 10, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 0, 0, 0, 0, 0, 0) };
    for (const place of [kink, upward]) {
      const answer = AutoMovieKinematicsPathPlaying.play({ place, attitude: laid.attitude, heading: null, bank: balanced, balance: null, progress: even(1), begin: 0, tolerance: TOLERANCE });
      assert.equal(answer.success ? "" : answer.errors[0]?.kind, "conflict");
      const { attitude: turned } = answer.value ?? assert.fail("Nothing is played.");
      assert.ok(turned && turned.coefficients.every(Number.isFinite));
      // No knot of the attitude jumps, up to the side of its four numbers.
      for (let piece = 1; piece < turned.times.length - 1; piece += 1) {
        const at = turned.times[piece] ?? Number.NaN;
        const [before, after] = [evaluateStagedCurve(turned, at - 1e-9), evaluateStagedCurve(turned, at)];
        assert.ok(Math.abs(Math.abs(dot(before, after)) / Math.hypot(...before) / Math.hypot(...after) - 1) < 1e-9);
      }
    }
    // A way straight on and then around a circle at once: the frame leans by half at the joint.
    const joint: Curve = { ...kink, coefficients: kink.coefficients.slice() };
    const leaned = AutoMovieKinematicsPathPlaying.play({ place: joint, attitude: laid.attitude, heading: null, bank: balanced, balance: null, progress: even(1), begin: 0, tolerance: TOLERANCE });
    // At the joint 10 m/s with a sideways acceleration of 40 m/s² ask for atan(40 / 9.81).
    const [i = 0, j = 0, k = 0, r = 0] = evaluateStagedCurve(leaned.value?.attitude ?? null, 0.5);
    const lean = 2 * Math.atan2(Math.hypot(i, j, k), Math.abs(r)) * DEGREES;
    assert.ok(Math.abs(lean - (Math.atan(40 / FALL) * DEGREES) / 2) < 1);
    const short = AutoMovieKinematicsPathPlaying.play({ place: laid.place, attitude: laid.attitude, heading: steady(5, 0.5), bank: null, balance: null, progress: even(1), begin: 0, tolerance: TOLERANCE });
    assert.deepEqual(short.success ? (short.warnings ?? []).map((one) => one.kind) : [], ["missing"]);
    assert.deepEqual(evaluateStagedCurve(short.value?.attitude ?? null, 0.4), evaluateStagedCurve(short.value?.attitude ?? null, 1));
    const bare = AutoMovieKinematicsPathPlaying.play({ place: laid.place, attitude: null, heading: steady(5, 1), bank: null, balance: null, progress: even(1), begin: 0, tolerance: TOLERANCE });
    assert.equal(bare.success ? "" : bare.errors[0]?.kind, "conflict");
    assert.deepEqual(evaluateStagedCurve(bare.value?.place ?? null, 1), evaluateStagedCurve(laid.place, 1));
  });

  /** Acceleration less gravity of a way under an even pace. */
  const pushOf = (place: Curve, seconds: number, second: number): readonly number[] =>
    evaluateStagedCurve(place, second / seconds, 2).map((one, c) => one / seconds ** 2 + (c === 1 ? FALL : 0));

  test("a balanced frame of any attitude turns its up onto the push of its support, on any way", (): void => {
    const next = draw(11);
    for (let round = 0; round < 40; round += 1) {
      const place: Curve = { kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: Float64Array.from({ length: 12 }, () => 3 * next()) };
      const numbers: readonly number[] = [next(), next(), next(), 1.5];
      const size: number = Math.hypot(...numbers);
      const own: Curve = { kind: "attitude", width: 4, times: Float64Array.of(0, 1), coefficients: Float64Array.from(numbers.flatMap((one) => [one / size, 0, 0, 0])) };
      const seconds: number = 2 + next();
      const { attitude: turned, error } = acceptStaged(AutoMovieKinematicsPathPlaying.play({
        place, attitude: own, heading: null, bank: null, balance: balanced, progress: even(seconds), begin: 0, tolerance: TOLERANCE,
      }));
      assert.ok(error.angle <= TOLERANCE.angle);
      for (let step = 0; step <= 50; step += 1) {
        const second: number = (seconds * step) / 50;
        const push: readonly number[] = pushOf(place, seconds, second);
        for (const axis of [0, 1, 2] as const)
          assert.ok(Math.abs(dot(axisOf(turned, second, axis), push) / Math.hypot(...push) - axisOf(own, 0, axis)[1]) <= TOLERANCE.angle / DEGREES + 1e-9);
      }
    }
  });

  test("a balanced frame leans forward as it gains speed and back as it brakes, and stands upright at rest", (): void => {
    const laid = route([{ kind: "straight", length: 10 }]);
    const pace: Curve = resting(4, [0, 1]);
    const answer = AutoMovieKinematicsPathPlaying.play({
      place: laid.place, attitude: laid.attitude, heading: null, bank: null, balance: balanced, progress: pace, begin: 0, tolerance: TOLERANCE,
    });
    assert.deepEqual(answer.success ? (answer.warnings ?? []).map((one) => one.kind) : [], ["missed"]);
    const forward = (second: number): number => {
      const [ahead, up] = [evaluateStagedCurve(laid.place, 0.5, 1), axisOf(answer.value?.attitude ?? null, second, 1)];
      return Math.asin(dot(ahead, up) / Math.hypot(...ahead)) * DEGREES;
    };
    // The acceleration falls evenly from 3.75 to -3.75 m/s², and the first and the last second ease it.
    for (const second of [1, 1.5, 2, 2.5, 3]) assert.ok(Math.abs(forward(second) - Math.atan((3.75 * (1 - second / 2)) / FALL) * DEGREES) <= 2 * TOLERANCE.angle);
    for (const second of [0, 4]) assert.ok(Math.abs(forward(second)) <= 2 * TOLERANCE.angle);
  });

  test("a frame in free fall has no support to turn onto, and one without weight points along its push", (): void => {
    const thrown: Curve = { kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 0, 0, 0, 0, 5, -FALL / 2, 0, 0, 3, 0, 0) };
    const loose = AutoMovieKinematicsPathPlaying.play({
      place: thrown, attitude: steadyTurn, heading: null, bank: null, balance: balanced, progress: even(1), begin: 0, tolerance: TOLERANCE,
    });
    assert.deepEqual(loose.success ? (loose.warnings ?? []).map((one) => one.kind) : [], ["undecided"]);
    assert.ok(Math.abs(axisOf(loose.value?.attitude ?? null, 0.5, 1)[1] - 1) < 1e-9);
    const pushed: Curve = { ...thrown, coefficients: Float64Array.of(0, 1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0) };
    const free = acceptStaged(AutoMovieKinematicsPathPlaying.play({
      place: pushed, attitude: steadyTurn, heading: null, bank: null, balance: { type: "balanced", fall: 0 }, progress: even(1), begin: 0, tolerance: TOLERANCE,
    }));
    assert.ok(Math.abs(axisOf(free.attitude, 0.5, 1)[0] - 1) < 1e-6);
  });
});

test("touching the crease of a way does not use its far slope", (): void => {
  const place: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times: Float64Array.of(0, 0.5, 1),
    coefficients: Float64Array.of(
      0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0.5, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    ),
  };
  const played: AutoMovieKinematicsPathPlaying.IPlayed = acceptStaged(AutoMovieKinematicsPathPlaying.play({
    place, heading: null, attitude: null, bank: null, balance: null, begin: 3,
    progress: { kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 2, -2, 0) },
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
  }));
  // The whole out-and-back journey stays on the unit-slope segment.
  assert.equal(played.place.times.length, 2);
  for (const t of [1, 0.5, 0, 0.75, 0.25]) {
    assert.ok(Math.abs(evaluateStagedCurve(played.place, 3 + t)[0]! - 2 * t * (1 - t)) <= played.error.distance);
    assert.equal(evaluateStagedCurve(played.place, 3 + t, 1)[0], 2 - 4 * t);
  }
});

test("a quartic journey retains a certified curve beside a zero tolerance finding", (): void => {
  const times: Float64Array = Float64Array.of(0, 1);
  const played: ReturnType<typeof AutoMovieKinematicsPathPlaying.play> = AutoMovieKinematicsPathPlaying.play({
    place: { kind: "place", width: 3, times, coefficients: Float64Array.of(0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0) },
    heading: null, attitude: null, bank: null, balance: null, begin: 0,
    progress: { kind: "scalar", width: 1, times, coefficients: Float64Array.of(0, 0, 1, 0) },
    tolerance: { distance: 0, angle: 0.1, time: 0.001 },
  });
  assert.ok(!played.success);
  assert.deepEqual(played.errors.map(({ kind, segments }: (typeof played.errors)[number]): unknown[] => [kind, segments]), [["range", ["tolerance", "distance"]]]);
  const { place, error }: AutoMovieKinematicsPathPlaying.IPlayed = played.value;
  // On [0,h] the error of the endpoint cubic for t^4 peaks at h/2.
  const h: number = place.times[1]!;
  assert.ok(h > 0 && h < 1);
  const q: number = h / 2;
  const miss: number = Math.abs(evaluateStagedCurve(place, q)[0]! - q * q * q * q);
  assert.ok(miss > 0 && miss <= error.distance * (1 + 8 * Number.EPSILON));
  assert.ok(error.distance < 0.0625);
});

test("play skips attitude composition on null attitude, keeps exact piece count on linear progress, and preserves edit/restore parity", (): void => {
  const place: IAutoMovieStagedCurve = {
    kind: "place",
    width: 3,
    times: Float64Array.of(0, 1),
    coefficients: Float64Array.of(0, 2, -1, 0.5, 1, 0, 0.5, 0, 0, -1, 0, 0),
  };
  const progress: IAutoMovieStagedCurve = {
    kind: "scalar",
    width: 1,
    times: Float64Array.of(0, 2),
    coefficients: Float64Array.of(0, 0.5, 0, 0),
  };
  const baseProps: AutoMovieKinematicsPathPlaying.IProps = {
    place,
    attitude: null,
    heading: null,
    bank: null,
    balance: null,
    progress,
    begin: 0,
    tolerance: { distance: 1e-4, angle: 0.1, time: 1e-3 },
  };
  const initial = acceptStaged(AutoMovieKinematicsPathPlaying.play(baseProps));
  // Direct composeWay fast path: single cubic piece with zero attitude or roll work.
  assert.equal(initial.place.times.length, 2);
  assert.equal(initial.attitude, null);
  assert.equal(initial.roll, null);
  assert.ok(initial.error.distance <= 1e-4);

  // Edit progress coefficient, verify change, then restore and verify exact bit parity.
  const editedProgress: IAutoMovieStagedCurve = {
    ...progress,
    times: Float64Array.of(0, 4),
    coefficients: Float64Array.of(0, 0.25, 0, 0),
  };
  const edited = acceptStaged(AutoMovieKinematicsPathPlaying.play({ ...baseProps, progress: editedProgress }));
  assert.notDeepEqual(edited.place, initial.place);
  const restored = acceptStaged(AutoMovieKinematicsPathPlaying.play(baseProps));
  assert.deepEqual(restored, initial);
});
