import type { IAutoMovieStagedCurve, IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { evaluateStagedCurve } from "../internal/test/evaluateStagedCurve";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsPathTiming } from "./AutoMovieKinematicsPathTiming";

const straight = (to: number): IAutoMovieStagedCurve => ({
  kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, to, 0, 0),
});
const track = (to: number, limits: Partial<AutoMovieKinematicsPathTiming.ITrack>): AutoMovieKinematicsPathTiming.ITrack => ({
  curve: straight(to), speed: null, acceleration: null, braking: null, jerk: null, limit: null, ...limits,
});
const time = (props: Partial<AutoMovieKinematicsPathTiming.IProps>): IAutoMovieStagingResult<AutoMovieKinematicsPathTiming.ITiming> =>
  AutoMovieKinematicsPathTiming.time({
    along: [], pace: { type: "fastest" }, start: 0, end: 0, duration: null, marks: [], rests: [], tolerance: 1e-4, ...props,
  });

/** A curve through values with the given slopes at rising parameters. */
const through = (
  kind: "scalar" | "place", times: readonly number[], values: readonly (readonly number[])[], slopes: readonly (readonly number[])[],
): IAutoMovieStagedCurve => ({
  kind,
  width: kind === "scalar" ? 1 : 3,
  times: Float64Array.from(times),
  coefficients: Float64Array.from(times.slice(1).flatMap((to, piece) => values[piece].flatMap((value, c) => {
    const [h, from, last] = [to - times[piece], slopes[piece][c], slopes[piece + 1][c]];
    const mean = (values[piece + 1][c] - value) / h;
    return [value, from, (3 * mean - 2 * from - last) / h, (from + last - 2 * mean) / (h * h)];
  }))),
});
/** Speed and acceleration of a curve along its way at a second, by the chain rule. */
const motionAt = (
  curve: IAutoMovieStagedCurve, progress: IAutoMovieStagedCurve, piece: number, second: number,
): readonly [speed: number, acceleration: number, rate: number] => {
  const k = progress.coefficients.slice(4 * piece, 4 * piece + 4);
  const placeAt = (at: number): number => k[0] + at * (k[1] + at * (k[2] + at * k[3]));
  const place = placeAt(second);
  // The part of the curve in which this piece of the timing lies, also at its ends.
  const middle = placeAt((progress.times[piece + 1] - progress.times[piece]) / 2);
  const rate = k[1] + second * (2 * k[2] + 3 * second * k[3]);
  const change = 2 * k[2] + 6 * second * k[3];
  let part = curve.times.length - 2;
  while (part > 0 && curve.times[part] > middle) --part;
  const u = place - curve.times[part];
  const first: number[] = [];
  const bent: number[] = [];
  for (let c = 0; c < curve.width; ++c) {
    const at = 4 * (curve.width * part + c);
    first.push(curve.coefficients[at + 1] + u * (2 * curve.coefficients[at + 2] + 3 * u * curve.coefficients[at + 3]));
    bent.push(2 * curve.coefficients[at + 2] + 6 * u * curve.coefficients[at + 3]);
  }
  const slope = curve.width === 1 ? first[0] : Math.hypot(...first);
  const bend = curve.width === 1 ? bent[0] : first.reduce((sum, one, c) => sum + one * bent[c], 0) / slope;
  return [slope * rate, slope * change + bend * rate * rate, rate];
};
/** The greatest shares of the limits of all tracks that a timing reaches, read at many seconds. */
const reached = (
  along: readonly AutoMovieKinematicsPathTiming.ITrack[], { progress }: AutoMovieKinematicsPathTiming.ITiming,
): { speed: number; gain: number; braking: number; slowest: number } => {
  const most = { speed: 0, gain: 0, braking: 0, slowest: Infinity };
  for (const { curve, speed, acceleration, braking } of along)
    for (let piece = 0; piece < progress.times.length - 1; ++piece)
      for (let sample = 0; sample <= 40; ++sample) {
        const [v, a, rate] = motionAt(curve, progress, piece, ((progress.times[piece + 1] - progress.times[piece]) * sample) / 40);
        const forward = v < 0 ? -a : a;
        most.speed = Math.max(most.speed, Math.abs(v) / (speed ?? Infinity));
        // At a turning place both limits hold, and rounding alone tells the direction.
        const [gain, loss] = [acceleration ?? Infinity, braking ?? acceleration ?? Infinity];
        const turning = Math.abs(v) < 1e-6;
        most.gain = Math.max(most.gain, forward / (turning ? Math.max(gain, loss) : gain));
        most.braking = Math.max(most.braking, -forward / (turning ? Math.max(gain, loss) : loss));
        most.slowest = Math.min(most.slowest, rate);
      }
  return most;
};
/** Numbers from 0 to 1 that are the same in every run. */
const draws = (seed: number): (() => number) => {
  let state = seed;
  return (): number => {
    state = (Math.imul(state, 48271) >>> 0) % 2147483647;
    return state / 2147483647;
  };
};

describe("Time along a known way", (): void => {
  test("the least duration is that of full speed between two ramps", (): void => {
    for (const [length, speed, acceleration] of [[10, 2, 1], [90, 30, 60]] as const) {
      const { duration, least } = acceptStaged(time({ along: [track(length, { speed, acceleration })] }));
      assert.ok(Math.abs(duration - (length / speed + speed / acceleration)) < 1e-3);
      assert.equal(least, duration);
    }
  });

  test("a short way never reaches full speed", (): void => {
    const { duration } = acceptStaged(time({ along: [track(1, { speed: 100, acceleration: 4 })] }));
    assert.ok(Math.abs(duration - 1) < 1e-3);
  });

  test("a rest within the way stops it for its time", (): void => {
    const { progress, duration } = acceptStaged(time({
      along: [track(8, { speed: 2, acceleration: 2 })], rests: [{ at: 0.5, seconds: 1.5 }],
    }));
    // Twice 4 metres from rest to rest take 3 seconds each.
    assert.ok(Math.abs(duration - 7.5) < 1e-3);
    for (const second of [3, 3.7, 4.5]) assert.ok(Math.abs((evaluateStagedCurve(progress, second)[0] ?? 0) - 0.5) < 1e-3);
  });

  test("a start in motion is kept", (): void => {
    const { progress } = acceptStaged(time({ along: [track(4, { speed: 2, acceleration: 1 })], start: 0.5 }));
    assert.ok(Math.abs((progress.coefficients[1] ?? 0) - 0.5) < 1e-6);
  });

  test("the slower of two curves decides, and is named", (): void => {
    const { duration, limited } = acceptStaged(time({
      along: [track(10, { speed: 5 }), track(180, { speed: 20 })], pace: { type: "even", ramp: 0 }, start: 1 / 9, end: 1 / 9,
    }));
    assert.ok(Math.abs(duration - 9) < 1e-3);
    assert.ok(limited.every((one) => one.track === 1 && one.by === "speed"));
  });

  test("less time than the limits allow is refused with the time that is needed", (): void => {
    const [error] = refuseStaged(time({ along: [track(10, { speed: 2, acceleration: 1 })], duration: 3 }));
    assert.equal(error?.kind, "missed");
    assert.match(error?.reason ?? "", /7/);
  });

  test("the parameter never falls and ends at 1", (): void => {
    const { progress, duration } = acceptStaged(time({
      along: [track(3, { speed: 2, acceleration: 3, jerk: 20 })], pace: { type: "eased" }, duration: 4,
    }));
    assert.ok(Math.abs((progress.times.at(-1) ?? 0) - duration) < 1e-9);
    for (let piece = 0; piece < progress.times.length - 1; piece += 1)
      assert.ok((progress.coefficients[4 * piece + 1] ?? -1) >= -1e-9);
  });

  test("gain and braking may differ", (): void => {
    // Without a limit of speed: sqrt(2 * 10 * (1 / 1 + 1 / 4)) s.
    const along = [track(10, { acceleration: 1, braking: 4 })];
    const timing = acceptStaged(time({ along }));
    assert.ok(Math.abs(timing.duration - 5) < 1e-9);
    assert.deepEqual(timing.limited.map(({ by }) => by), ["acceleration", "braking"]);
    assert.ok(Math.abs(timing.limited[0].interval.end - 4) < 1e-9);
  });

  test("the seconds do not depend on how the parameter runs along the way", (): void => {
    const bent: IAutoMovieStagedCurve = { ...straight(0), coefficients: Float64Array.of(0, 10 / 1.5, 5 / 1.5, 0) };
    const along = [track(0, { curve: bent, speed: 2, acceleration: 1 })];
    const timing = acceptStaged(time({ along }));
    assert.ok(timing.duration > 7 - 1e-9 && timing.duration < 7 * 1.03);
    const { speed, gain, braking } = reached(along, timing);
    assert.ok(Math.max(speed, gain, braking) <= 1 + 1e-9);
  });

  test("a joint that turns back on the way rests at its turn", (): void => {
    const turn: IAutoMovieStagedCurve = { ...straight(0), coefficients: Float64Array.of(0, 4, -4, 0) };
    const along = [track(0, { curve: turn, acceleration: 4 })];
    const timing = acceptStaged(time({ along }));
    // There and back over 1 with a gain and a braking of 4: twice 2 * sqrt(1 / 4) s.
    assert.ok(timing.duration > 2 - 1e-9 && timing.duration < 2 * 1.03);
  });

  test("no limit is exceeded between the samples of a random way", (): void => {
    const draw = draws(7);
    for (let way = 0; way < 40; ++way) {
      const times = [0, 0.2 + 0.1 * draw(), 0.5 + 0.1 * draw(), 0.8 + 0.1 * draw(), 1];
      const along = Array.from({ length: 1 + (way % 4) }, () => track(0, {
        curve: through("scalar", times, times.map(() => [2 * draw() - 1]), times.map(() => [6 * draw() - 3])),
        speed: 1 + 3 * draw(), acceleration: 4 + 20 * draw(), braking: 4 + 20 * draw(),
      }));
      const fast = acceptStaged(time({ along }));
      for (const timing of [fast, acceptStaged(time({ along, duration: 1.7 * fast.duration }))]) {
        const { speed, gain, braking, slowest } = reached(along, timing);
        assert.ok(Math.max(speed, gain, braking) <= 1 + 1e-9, `${way}: ${speed} ${gain} ${braking}`);
        assert.ok(slowest >= -1e-12);
      }
      const top = reached(along, fast);
      assert.ok(Math.max(top.speed, top.gain, top.braking) > 0.99);
    }
  });

  test("a start that needs more way than there is is refused", (): void => {
    const stop = (acceleration: number): IAutoMovieStagingResult<AutoMovieKinematicsPathTiming.ITiming> =>
      time({ along: [track(1, { speed: 9, acceleration })], start: 1 });
    assert.ok(Math.abs(acceptStaged(stop(0.5)).duration - 2) < 1e-9);
    const [error] = refuseStaged(stop(0.4));
    // 1 m/s needs 1.25 m at 0.4 m/s^2.
    assert.ok(error.kind === "missed" && Math.abs(Number(error.value) - 1.25) < 1e-9);
  });

  test("twice the time halves the speed and quarters the gain", (): void => {
    const along = [track(10, { speed: 2, acceleration: 1 })];
    const { speed, gain } = reached(along, acceptStaged(time({ along, duration: 14 })));
    assert.ok(Math.abs(speed - 0.5) < 1e-9 && Math.abs(gain - 0.25) < 1e-9);
  });

  test("speeds at both ends bound the longest time", (): void => {
    const slow = (duration: number | null): IAutoMovieStagingResult<AutoMovieKinematicsPathTiming.ITiming> =>
      time({ along: [track(1, { speed: 9, acceleration: 0.5 })], start: 1, end: 1, duration });
    const most = 4 * (1 - Math.sqrt(0.5));
    assert.ok(Math.abs((acceptStaged(slow(null)).most ?? 0) - most) < 1e-9);
    const timing = acceptStaged(slow(1.1));
    assert.ok(Math.abs(timing.duration - 1.1) < 1e-9);
    assert.equal(refuseStaged(slow(1.2))[0].kind, "missed");
  });

  test("a place that alone has limits takes the time of its length", (): void => {
    const radius = 10 / Math.PI;
    /** Half a circle of 10 m whose parameter slows down in the middle by the given share. */
    const half = (share: number): IAutoMovieStagedCurve => {
      const times = Array.from({ length: 41 }, (_, at) => at / 40);
      const turn = times.map((s) => Math.PI * (s + (share * Math.sin(2 * Math.PI * s)) / (2 * Math.PI)));
      const rate = times.map((s) => Math.PI * (1 + share * Math.cos(2 * Math.PI * s)));
      return through(
        "place", times,
        turn.map((angle) => [radius * Math.cos(angle), 1, radius * Math.sin(angle)]),
        turn.map((angle, at) => [-radius * Math.sin(angle) * rate[at], 0, radius * Math.cos(angle) * rate[at]]),
      );
    };
    for (const share of [0, 0.9]) {
      const along = [track(0, { curve: half(share), speed: 2, acceleration: 1 })];
      const timing = acceptStaged(time({ along }));
      assert.ok(Math.abs(timing.duration - 7) < 2e-3, `${timing.duration}`);
      const { speed, gain, braking } = reached(along, timing);
      assert.ok(Math.max(speed, gain, braking) <= 1 + 1e-6, `${speed} ${gain} ${braking}`);
      const longer = acceptStaged(time({ along, duration: 14 }));
      assert.ok(Math.abs(reached(along, longer).speed - 0.5) < 1e-3);
    }
  });

  test("an eased way is fastest half way and rests at both ends", (): void => {
    const along = [track(1, {})];
    const { progress } = acceptStaged(time({ along, pace: { type: "eased" }, duration: 1 }));
    assert.ok(Math.abs((evaluateStagedCurve(progress, 0.5)[0] ?? 0) - 0.5) < 1e-9);
    const { speed, gain } = reached([track(1, { speed: 1, acceleration: 1 })], { duration: 1, least: 0, most: null, progress, limited: [] });
    // The research measured 1.829 and 7.31 for the step of least change of acceleration.
    assert.ok(Math.abs(speed - 1.829) < 1e-3 && Math.abs(gain - 7.31) < 1e-2);
  });

  test("the least time of an eased way just reaches a limit", (): void => {
    for (const limits of [{ speed: 2 }, { acceleration: 3 }, { speed: 2, acceleration: 3, braking: 1 }]) {
      const along = [track(5, limits)];
      const timing = acceptStaged(time({ along, pace: { type: "eased", peak: 0.4 } }));
      const { speed, gain, braking } = reached(along, timing);
      const top = Math.max(speed, gain, braking);
      assert.ok(top <= 1 + 1e-9 && top > 0.998, `${top}`);
      assert.ok(timing.limited.length > 0);
    }
  });

  test("an eased way meets its end with the stated speed and never turns back", (): void => {
    const into = (end: number, duration: number): IAutoMovieStagingResult<AutoMovieKinematicsPathTiming.ITiming> =>
      time({ along: [track(1, {})], pace: { type: "eased" }, end, duration });
    const last = ({ progress }: AutoMovieKinematicsPathTiming.ITiming): readonly [number, number, number] => {
      const piece = progress.times.length - 2;
      return motionAt(straight(1), progress, piece, progress.times[piece + 1] - progress.times[piece]);
    };
    // At its fastest where it ends, so the acceleration is 0 there.
    const [speed, change] = last(acceptStaged(into(1.829, 1)));
    assert.ok(Math.abs(speed - 1.829) < 1e-9 && Math.abs(change) < 1e-2);
    // The longest time for 2 m/s over 1 m is 1.5 s, and it still gains speed at the end.
    const [fast, gains] = last(acceptStaged(into(2, 1.5)));
    assert.ok(Math.abs(fast - 2) < 1e-9 && gains > 0);
    const [error] = refuseStaged(into(2, 2));
    assert.ok(error.kind === "missed" && error.reason.includes("1.5 s"));
    // In 2 s it has 1.5 m/s at most.
    assert.ok(Math.abs(last(acceptStaged(into(1.5, 2)))[0] - 1.5) < 1e-9);
  });

  test("any peak and any two speeds join without a jump", (): void => {
    const draw = draws(11);
    for (let way = 0; way < 300; ++way) {
      const [start, end, peak] = [2 * draw() * (way % 2), 2 * draw(), 1 / 3 + draw() / 3];
      const duration = (3 / (end + 1.5 * start)) * (0.05 + 0.9 * draw());
      const { progress } = acceptStaged(time({ along: [track(1, {})], pace: { type: "eased", peak }, start, end, duration }));
      const pieces = progress.times.length - 1;
      let before: readonly [number, number, number] = [start, 0, start];
      for (let piece = 0; piece < pieces; ++piece) {
        const next = motionAt(straight(1), progress, piece, 0);
        const scale = 1 / (duration * duration);
        assert.ok(Math.abs(next[0] - before[0]) < 1e-9 * scale + 1e-9 && Math.abs(next[1] - before[1]) < 1e-8 * scale + 1e-8, `${way}`);
        for (let sample = 0; sample <= 10; ++sample)
          assert.ok(motionAt(straight(1), progress, piece, ((progress.times[piece + 1] - progress.times[piece]) * sample) / 10)[2] >= -1e-9);
        before = motionAt(straight(1), progress, piece, progress.times[piece + 1] - progress.times[piece]);
      }
      assert.ok(Math.abs(before[0] - end) < 1e-9 && Math.abs((evaluateStagedCurve(progress, duration)[0] ?? 0) - 1) < 1e-9);
    }
  });

  test("a share and a speed at the end give the time", (): void => {
    const { duration } = acceptStaged(time({ along: [track(1, {})], pace: { type: "eased", passes: 0.5 }, end: 2 }));
    assert.ok(Math.abs(duration - 1.829 / 2) < 1e-3);
    assert.equal(refuseStaged(time({ along: [track(1, {})], pace: { type: "eased", passes: 1 }, end: 2 }))[0].kind, "conflict");
  });

  test("a speed at the begin runs out within twice the way", (): void => {
    const slow = (duration: number): IAutoMovieStagingResult<AutoMovieKinematicsPathTiming.ITiming> =>
      time({ along: [track(1, {})], pace: { type: "eased" }, start: 1, duration });
    acceptStaged(slow(2));
    assert.equal(refuseStaged(slow(2.1))[0].kind, "missed");
  });

  test("an even way has one speed between its ramps", (): void => {
    const along = [track(10, { speed: 9, acceleration: 9 })];
    const { progress } = acceptStaged(time({ along, pace: { type: "even", ramp: 1 }, duration: 6 }));
    for (const second of [1, 2, 3.5, 5]) {
      let piece = progress.times.length - 2;
      while (progress.times[piece] > second) --piece;
      const [speed, change] = motionAt(straight(10), progress, piece, second - progress.times[piece]);
      assert.ok(Math.abs(speed - 2) < 1e-9 && Math.abs(change) < 1e-9);
    }
    // Two ramps of 0.5 s and a speed of 2 m/s at most: 10 / 2 + 0.5 s.
    const { duration } = acceptStaged(time({ along: [track(10, { speed: 2 })], pace: { type: "even", ramp: 0.5 } }));
    assert.ok(Math.abs(duration - 5.5) < 1e-3);
    assert.equal(refuseStaged(time({ along, pace: { type: "even", ramp: 0 } }))[0].kind, "conflict");
  });

  test("a speed at an end that is above a limit is refused whatever the time", (): void => {
    // 10 m with 0.3 of the way per second at the begin: 3 m/s, and 2 m/s are allowed.
    const along = [track(10, { speed: 2, acceleration: 50 })];
    for (const pace of [{ type: "fastest" }, { type: "even", ramp: 0.5 }, { type: "eased" }] as const) {
      const [error] = refuseStaged(time({ along, pace, start: 0.3, end: 0.1 }));
      assert.equal(error?.kind, "missed");
    }
    const [error] = refuseStaged(time({ along, pace: { type: "even", ramp: 0.5 }, start: 0.3, end: 0.1, duration: 1e6 }));
    assert.equal(error?.kind, "missed");
  });

  test("a corner is passed at rest or refused", (): void => {
    const corner: IAutoMovieStagedCurve = {
      kind: "place", width: 3, times: Float64Array.of(0, 0.5, 1),
      coefficients: Float64Array.of(0, 8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 8, 0, 0),
    };
    const along = [track(0, { curve: corner, speed: 2, acceleration: 2 })];
    assert.equal(refuseStaged(time({ along }))[0].kind, "conflict");
    // Twice 4 m from rest to rest, 3 s each.
    assert.ok(Math.abs(acceptStaged(time({ along, rests: [{ at: 0.5, seconds: 0 }] })).duration - 6) < 1e-9);
  });

  test("a thousand times the size takes the same time", (): void => {
    for (const pace of [{ type: "fastest" }, { type: "eased" }] as const) {
      const [small, large] = [1, 1000].map((size) =>
        acceptStaged(time({ pace, along: [track(3 * size, { speed: 2 * size, acceleration: 5 * size, braking: 3 * size })] })).duration);
      assert.ok(Math.abs(small - large) < 1e-9);
    }
  });

  test("a way without a limit and without a time is refused, and so is a pace that is not solved yet", (): void => {
    assert.equal(refuseStaged(time({ along: [track(3, {})] }))[0].kind, "missing");
    assert.equal(refuseStaged(time({ along: [track(3, { speed: 2 })] }))[0].kind, "missing");
    assert.equal(refuseStaged(time({ along: [track(3, {})], pace: { type: "eased" } }))[0].kind, "missing");
    for (const pace of [{ type: "damped", frequency: 1 }, { type: "keyed" }, { type: "fastest", acceleration: 1, jerk: 1 }] as const)
      assert.equal(refuseStaged(time({ along: [track(3, {})], pace }))[0].kind, "unsupported");
  });

  test("a hinge, an arm and a rail are timed by one law", (): void => {
    // A hinge that turns by 90 degrees with 30 degrees/s and 60 degrees/s^2.
    const hinge = [track(90, { speed: 30, acceleration: 60 })];
    assert.ok(Math.abs(acceptStaged(time({ along: hinge })).duration - 3.5) < 1e-9);
    assert.ok(refuseStaged(time({ along: hinge, duration: 3 }))[0].reason.includes("3.5 s"));
    // A cup set down over 0.4 m in 0.8 s, and the same way met at 0.68 of the whole movement.
    const cup = [track(0.4, { speed: 1, acceleration: 9 })];
    const down = acceptStaged(time({ along: cup, pace: { type: "eased" }, duration: 0.8 }));
    assert.ok(Math.abs(reached(cup, down).speed - 0.9145) < 1e-3);
    const { progress } = acceptStaged(time({ along: cup, pace: { type: "eased", passes: 0.68 }, duration: 0.8 }));
    const piece = progress.times.length - 2;
    const [speed] = motionAt(straight(0.4), progress, piece, progress.times[piece + 1] - progress.times[piece]);
    assert.ok(Math.abs(speed - 0.615) < 2e-3, `${speed}`);
    // A carriage on a rail that waits 10 s after 200 m and goes on.
    const rail = acceptStaged(time({ along: [track(400, { speed: 40, acceleration: 8 })], rests: [{ at: 0.5, seconds: 10 }] }));
    assert.ok(Math.abs(rail.duration - 30) < 1e-9);
  });
});
