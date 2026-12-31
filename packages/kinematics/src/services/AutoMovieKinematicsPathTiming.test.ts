import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { evaluateStagedCurve } from "../internal/test/evaluateStagedCurve";
import { missStaged } from "../internal/test/missStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsEasedStep } from "./AutoMovieKinematicsEasedStep";
import { AutoMovieKinematicsPathTiming } from "./AutoMovieKinematicsPathTiming";

/** Within this two places are one, as at the end of a single chain in metres. It is a tenth of the tolerance of time in seconds. */
const NEAR = 1e-4;

/** Share by which a limit may be passed that one part in ten thousand more time would keep. A change of acceleration goes with the third power of the time. */
const KEPT = 3e-4;

type IAnswer = ReturnType<typeof AutoMovieKinematicsPathTiming.time>;

const straight = (to: number): IAutoMovieStagedCurve => ({
  kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, to, 0, 0),
});
const track = (to: number, limits: Partial<AutoMovieKinematicsPathTiming.ITrack>): AutoMovieKinematicsPathTiming.ITrack => ({
  curve: straight(to), speed: null, acceleration: null, braking: null, jerk: null, limit: null, ...limits,
});
const time = (props: Partial<AutoMovieKinematicsPathTiming.IProps>): IAnswer =>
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
  // The part of the curve that lies beside this second within the piece, also at its ends.
  const half = (progress.times[piece + 1] - progress.times[piece]) / 2;
  const middle = placeAt(second + 1e-6 * (half - second));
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
/** Check the whole course from 0 to 1, forward, without a jump of its speed. */
const wholeCourse = (value: AutoMovieKinematicsPathTiming.ITiming | null): AutoMovieKinematicsPathTiming.ITiming => {
  assert.ok(value !== null);
  const { times, coefficients } = value.progress;
  assert.ok(Math.abs((times.at(-1) ?? 0) - value.duration) < NEAR * value.duration);
  let [place, rate] = [0, coefficients[1] ?? 0];
  for (let piece = 0; piece < times.length - 1; ++piece) {
    const [c0 = NaN, c1 = NaN, c2 = NaN, c3 = NaN] = coefficients.slice(4 * piece, 4 * piece + 4);
    const seconds = (times[piece + 1] ?? 0) - (times[piece] ?? 0);
    const scale = Math.max(1, Math.abs(rate), 1 / value.duration);
    assert.ok(seconds > 0 && Math.abs(c0 - place) < NEAR && Math.abs(c1 - rate) < NEAR * scale, `${piece}: ${c0} ${place}, ${c1} ${rate}`);
    for (let sample = 0; sample <= 20; ++sample) {
      const at = (seconds * sample) / 20;
      assert.ok(c1 + at * (2 * c2 + 3 * at * c3) >= -1e-9 * scale, `${piece} runs back`);
    }
    place = c0 + seconds * (c1 + seconds * (c2 + seconds * c3));
    rate = c1 + seconds * (2 * c2 + 3 * seconds * c3);
  }
  assert.ok(Math.abs(place - 1) < NEAR, `${place}`);
  return value;
};
/** A missed request still gives a whole course. */
const drawn = (answer: IAnswer): AutoMovieKinematicsPathTiming.ITiming =>
  wholeCourse(missStaged(answer).value);
/** Changes of the parameter per second at the begin and at the end of a timing. */
const endRates = ({ progress, duration }: AutoMovieKinematicsPathTiming.ITiming): readonly [number, number] =>
  [evaluateStagedCurve(progress, 0, 1)[0] ?? NaN, evaluateStagedCurve(progress, duration, 1)[0] ?? NaN];
/** The greatest change of acceleration of a curve in any piece of a timing, from differences between many seconds. */
const sharpest = (curve: IAutoMovieStagedCurve, { progress }: AutoMovieKinematicsPathTiming.ITiming): number => {
  let most = 0;
  for (let piece = 0; piece < progress.times.length - 1; ++piece) {
    const step = (progress.times[piece + 1] - progress.times[piece]) / 8;
    // Shorter steps show the rounding of the acceleration alone.
    if (step < 1e-6) continue;
    for (let sample = 0; sample < 8; ++sample) {
      const [before, after] = [sample, sample + 1].map((at) => motionAt(curve, progress, piece, at * step)[1]);
      most = Math.max(most, Math.abs(after - before) / step);
    }
  }
  return most;
};
/** Half a circle of 10 m whose parameter slows down in the middle by the given share. */
const halfCircle = (share: number): IAutoMovieStagedCurve => {
  const radius = 10 / Math.PI;
  const times = Array.from({ length: 41 }, (_, at) => at / 40);
  const turn = times.map((s) => Math.PI * (s + (share * Math.sin(2 * Math.PI * s)) / (2 * Math.PI)));
  const rate = times.map((s) => Math.PI * (1 + share * Math.cos(2 * Math.PI * s)));
  return through(
    "place", times,
    turn.map((angle) => [radius * Math.cos(angle), 1, radius * Math.sin(angle)]),
    turn.map((angle, at) => [-radius * Math.sin(angle) * rate[at], 0, radius * Math.cos(angle) * rate[at]]),
  );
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
    assert.ok(Math.abs((progress.coefficients[1] ?? 0) - 0.5) < NEAR);
  });

  test("the slower of two curves decides, and is named", (): void => {
    const { duration, tight } = acceptStaged(time({
      along: [track(10, { speed: 5 }), track(180, { speed: 20 })], pace: { type: "even", ramp: 0 }, start: 1 / 9, end: 1 / 9,
    }));
    assert.ok(Math.abs(duration - 9) < 1e-3);
    assert.deepEqual(tight, { track: 1, by: "speed" });
  });

  test("less time than the limits allow is kept, and told with the time that is needed", (): void => {
    const along = [track(10, { speed: 2, acceleration: 1 })];
    const answer = time({ along, duration: 3.5 });
    const [error, ...others] = refuseStaged(answer);
    assert.equal(error?.kind, "missed");
    assert.match(error?.reason ?? "", /7/);
    assert.equal(others.length, 0);
    // The same course in half of its time: twice the speed and four times the gain.
    const timing = drawn(answer);
    assert.ok(Math.abs(timing.duration - 3.5) < NEAR && Math.abs(timing.least - 7) < NEAR);
    const { speed, gain, braking } = reached(along, timing);
    assert.ok(Math.abs(speed - 2) < NEAR && Math.abs(gain - 4) < NEAR && Math.abs(braking - 4) < NEAR);
  });

  test("a stated time below the shortest course that was found is undecided where nothing proves it", (): void => {
    const turning = through("scalar", [0, 0.4, 1], [[0], [2], [1]], [[4], [0], [-3]]);
    const along = [track(0, { curve: turning, speed: 3, acceleration: 6 }), track(5, { speed: 3, acceleration: 6 })];
    const { least } = acceptStaged(time({ along }));
    const answer = time({ along, duration: 0.9 * least });
    assert.deepEqual(refuseStaged(answer).map(({ kind }) => kind), ["undecided"]);
    assert.ok(Math.abs(drawn(answer).duration - 0.9 * least) < NEAR);
  });

  test("any two speeds and any time have a course, whatever the pace", (): void => {
    const draw = draws(23);
    const paces = [
      { type: "fastest" }, { type: "even", ramp: 0 }, { type: "even", ramp: 0.7 }, { type: "eased", peak: 0.4 },
      { type: "eased", passes: 1 }, { type: "damped", frequency: 0.6 }, { type: "keyed" },
    ] as const;
    for (let way = 0; way < 210; ++way) {
      const pace = paces[way % paces.length] ?? { type: "fastest" };
      const [start, end, duration] = [way % 3 === 0 ? 0 : 4 * draw(), way % 4 === 0 ? 0 : 4 * draw(), 0.05 + 3 * draw()];
      const limits = { speed: 0.5 + draw(), acceleration: 0.5 + 3 * draw(), jerk: way % 2 === 0 ? null : 2 + 9 * draw() };
      const answer = time({ along: [track(1, limits)], pace, start, end, duration });
      const timing = answer.success ? answer.value : drawn(answer);
      assert.ok(Math.abs(timing.duration - duration) < 2e-4, `${way}: ${timing.duration} for ${duration}`);
      const [first, last] = endRates(timing);
      assert.ok(Math.abs(first - start) < NEAR * (1 + start), `${way} begins with ${first} for ${start}`);
      // An eased way ends with the speed that its time and its share allow.
      if (pace.type !== "eased") assert.ok(Math.abs(last - end) < NEAR * (1 + end), `${way} ends with ${last} for ${end}`);
    }
  });

  test("a stated time that the pauses alone fill leaves the way half of it", (): void => {
    const answer = time({ along: [track(8, { speed: 2, acceleration: 2 })], rests: [{ at: 0.5, seconds: 4 }], duration: 3 });
    assert.equal(refuseStaged(answer)[0]?.kind, "missed");
    const { progress } = drawn(answer);
    for (const second of [0.75, 1.5, 2.25]) assert.ok(Math.abs((evaluateStagedCurve(progress, second)[0] ?? 0) - 0.5) < NEAR);
    assert.equal(missStaged(time({ along: [track(8, {})], duration: 0 })).value, null);
  });

  test("a limit of 0 holds nothing that stands, and is told of what moves", (): void => {
    const hold = { speed: 0, acceleration: 0 };
    assert.ok(Math.abs(acceptStaged(time({ along: [track(10, { speed: 2, acceleration: 1 }), track(0, hold)] })).duration - 7) < NEAR);
    // Where no speed may change, the one that is there goes on.
    for (const [acceleration, braking] of [[0, 0], [0, 1], [1, 0]] as const) {
      const goes = { along: [track(1, { speed: 2, acceleration, braking })], start: 1, end: 1 };
      assert.ok(Math.abs(acceptStaged(time(goes)).duration - 1) < NEAR);
      assert.ok(Math.abs(acceptStaged(time({ ...goes, duration: 1 })).duration - 1) < NEAR);
      assert.deepEqual(endRates(drawn(time({ ...goes, duration: 1.2 }))).map((rate) => Math.round(rate * 1e4) / 1e4), [1, 1]);
    }
    for (const pace of [{ type: "fastest" }, { type: "eased" }] as const)
      for (const limits of [hold, { speed: 2, acceleration: 0 }]) {
        assert.equal(missStaged(time({ along: [track(1, limits)], pace })).value, null);
        const answer = time({ along: [track(1, limits)], pace, duration: 2 });
        assert.equal(refuseStaged(answer)[0]?.kind, "missed");
        assert.equal(drawn(answer).duration, 2);
      }
  });

  test("the parameter never falls and ends at 1", (): void => {
    const { progress, duration } = acceptStaged(time({
      along: [track(3, { speed: 2, acceleration: 3, jerk: 20 })], pace: { type: "eased" }, duration: 4,
    }));
    assert.ok(Math.abs((progress.times.at(-1) ?? 0) - duration) < NEAR);
    for (let piece = 0; piece < progress.times.length - 1; piece += 1)
      assert.ok((progress.coefficients[4 * piece + 1] ?? -1) >= -1e-9);
  });

  test("gain and braking may differ", (): void => {
    // Without a limit of speed: sqrt(2 * 10 * (1 / 1 + 1 / 4)) s.
    const along = [track(10, { acceleration: 1, braking: 4 })];
    const timing = acceptStaged(time({ along }));
    assert.ok(Math.abs(timing.duration - 5) < NEAR);
    assert.equal(timing.tight?.by, "acceleration");
    // It gains for 4 s and brakes for 1 s.
    assert.ok(Math.abs((evaluateStagedCurve(timing.progress, 4)[0] ?? 0) - 0.8) < NEAR);
  });

  test("the seconds do not depend on how the parameter runs along the way", (): void => {
    const bent: IAutoMovieStagedCurve = { ...straight(0), coefficients: Float64Array.of(0, 10 / 1.5, 5 / 1.5, 0) };
    const along = [track(0, { curve: bent, speed: 2, acceleration: 1 })];
    const timing = acceptStaged(time({ along }));
    assert.ok(timing.duration > 7 - 1e-9 && timing.duration < 7 * 1.03);
    const { speed, gain, braking } = reached(along, timing);
    assert.ok(Math.max(speed, gain, braking) <= 1 + KEPT);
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
        assert.ok(Math.max(speed, gain, braking) <= 1 + KEPT, `${way}: ${speed} ${gain} ${braking}`);
        assert.ok(slowest >= -1e-12);
      }
      const top = reached(along, fast);
      assert.ok(Math.max(top.speed, top.gain, top.braking) > 0.99);
    }
  });

  test("a start that needs more way than there is brakes harder, and that is told", (): void => {
    const stop = (acceleration: number): IAnswer =>
      time({ along: [track(1, { speed: 9, acceleration })], start: 1 });
    assert.ok(Math.abs(acceptStaged(stop(0.5)).duration - 2) < NEAR);
    const [error] = refuseStaged(stop(0.4));
    // 1 m/s needs 1.25 m at 0.4 m/s^2.
    assert.ok(error.kind === "missed" && Math.abs(Number(error.value) - 1.25) < NEAR);
    // An even loss of speed over the whole way takes 2 s.
    const timing = drawn(stop(0.4));
    assert.ok(Math.abs(timing.duration - 2) < NEAR);
    assert.deepEqual(endRates(timing).map((rate) => Math.round(rate * 1e4) / 1e4), [1, 0]);
  });

  test("twice the time halves the speed and quarters the gain", (): void => {
    const along = [track(10, { speed: 2, acceleration: 1 })];
    const { speed, gain } = reached(along, acceptStaged(time({ along, duration: 14 })));
    assert.ok(Math.abs(speed - 0.5) < NEAR && Math.abs(gain - 0.25) < NEAR);
  });

  test("a longer time from rest to rest is the same course at a slower pace", (): void => {
    const turning = through("scalar", [0, 0.4, 1], [[0], [2], [1]], [[4], [0], [-3]]);
    const other = through("scalar", [0, 1], [[0], [3]], [[1], [6]]);
    const limits = { speed: 3, acceleration: 6, braking: 4 };
    const ways = [
      [track(10, limits)], [track(10, { ...limits, jerk: 9 })], [track(0, { curve: halfCircle(0.6), ...limits })],
      [track(0, { curve: turning, ...limits }), track(5, limits)],
      [track(0, { curve: other, ...limits, jerk: 40 }), track(1, limits)],
    ];
    for (const along of ways)
      for (const pace of [{ type: "fastest" }, { type: "eased", peak: 0.4 }] as const) {
        const least = acceptStaged(time({ along, pace }));
        for (const slower of [1.25, 3]) {
          const { progress } = acceptStaged(time({ along, pace, duration: slower * least.duration }));
          // The bends lie at the same shares of the time, so what was solved at them stays.
          assert.equal(progress.times.length, least.progress.times.length);
          progress.times.forEach((second, at) => assert.ok(Math.abs(second - slower * (least.progress.times[at] ?? 0)) < NEAR));
          for (let share = 0; share <= 1; share += 0.05) {
            const second = share * least.duration;
            for (const order of [0, 1] as const)
              assert.ok(Math.abs((evaluateStagedCurve(progress, slower * second, order)[0] ?? 0) * slower ** order
                - (evaluateStagedCurve(least.progress, second, order)[0] ?? 0)) < NEAR);
          }
        }
      }
  });

  test("speeds at both ends bound the longest time", (): void => {
    const slow = (duration: number | null): IAnswer =>
      time({ along: [track(1, { speed: 9, acceleration: 0.5 })], start: 1, end: 1, duration });
    const most = 4 * (1 - Math.sqrt(0.5));
    assert.ok(Math.abs((acceptStaged(slow(null)).most ?? 0) - most) < NEAR);
    const timing = acceptStaged(slow(1.1));
    assert.ok(Math.abs(timing.duration - 1.1) < NEAR);
    assert.equal(refuseStaged(slow(1.2))[0].kind, "missed");
    // The time and both speeds stay, and the way slows down more than it may.
    const longer = drawn(slow(1.2));
    assert.ok(Math.abs(longer.duration - 1.2) < NEAR);
    for (const rate of endRates(longer)) assert.ok(Math.abs(rate - 1) < NEAR);
  });

  test("a place that alone has limits takes the time of its length", (): void => {
    for (const share of [0, 0.9]) {
      const along = [track(0, { curve: halfCircle(share), speed: 2, acceleration: 1 })];
      const timing = acceptStaged(time({ along }));
      assert.ok(Math.abs(timing.duration - 7) < 2e-3, `${timing.duration}`);
      const { speed, gain, braking } = reached(along, timing);
      assert.ok(Math.max(speed, gain, braking) <= 1 + KEPT, `${speed} ${gain} ${braking}`);
      const longer = acceptStaged(time({ along, duration: 14 }));
      assert.ok(Math.abs(reached(along, longer).speed - 0.5) < 1e-3);
    }
  });

  test("an eased way is fastest half way and rests at both ends", (): void => {
    const along = [track(1, {})];
    const { progress } = acceptStaged(time({ along, pace: { type: "eased" }, duration: 1 }));
    assert.ok(Math.abs((evaluateStagedCurve(progress, 0.5)[0] ?? 0) - 0.5) < NEAR);
    const { speed, gain } = reached([track(1, { speed: 1, acceleration: 1 })], { duration: 1, least: 0, most: null, progress, tight: null });
    // The research measured 1.829 and 7.31 for the step of least change of acceleration.
    assert.ok(Math.abs(speed - 1.829) < 1e-3 && Math.abs(gain - 7.31) < 1e-2);
  });

  test("the least time of an eased way just reaches a limit", (): void => {
    for (const limits of [{ speed: 2 }, { acceleration: 3 }, { speed: 2, acceleration: 3, braking: 1 }]) {
      const along = [track(5, limits)];
      const timing = acceptStaged(time({ along, pace: { type: "eased", peak: 0.4 } }));
      const { speed, gain, braking } = reached(along, timing);
      const top = Math.max(speed, gain, braking);
      assert.ok(top <= 1 + KEPT && top > 0.998, `${top}`);
      assert.equal(timing.tight?.track, 0);
    }
  });

  test("an eased way meets its end with the stated speed and never turns back", (): void => {
    const into = (end: number, duration: number): IAnswer =>
      time({ along: [track(1, {})], pace: { type: "eased" }, end, duration });
    const last = ({ progress }: AutoMovieKinematicsPathTiming.ITiming): readonly [number, number, number] => {
      const piece = progress.times.length - 2;
      return motionAt(straight(1), progress, piece, progress.times[piece + 1] - progress.times[piece]);
    };
    // At its fastest where it ends, so the acceleration is 0 there.
    const [speed, change] = last(acceptStaged(into(1.829, 1)));
    assert.ok(Math.abs(speed - 1.829) < NEAR && Math.abs(change) < 1e-2);
    // The longest time for 2 m/s over 1 m is 1.5 s, and it still gains speed at the end.
    const [fast, gains] = last(acceptStaged(into(2, 1.5)));
    assert.ok(Math.abs(fast - 2) < NEAR && gains > 0);
    const [error] = refuseStaged(into(2, 2));
    assert.ok(error.kind === "missed" && error.reason.includes("1.5 s"));
    // In 2 s it has 1.5 m/s at most, and that is what it gets.
    assert.ok(Math.abs(last(drawn(into(2, 2)))[0] - 1.5) < NEAR);
    assert.ok(Math.abs(last(acceptStaged(into(1.5, 2)))[0] - 1.5) < NEAR);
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
        assert.ok(Math.abs(next[0] - before[0]) < NEAR * scale && Math.abs(next[1] - before[1]) < NEAR * scale, `${way}`);
        for (let sample = 0; sample <= 10; ++sample)
          assert.ok(motionAt(straight(1), progress, piece, ((progress.times[piece + 1] - progress.times[piece]) * sample) / 10)[2] >= -1e-9);
        before = motionAt(straight(1), progress, piece, progress.times[piece + 1] - progress.times[piece]);
      }
      assert.ok(Math.abs(before[0] - end) < NEAR && Math.abs((evaluateStagedCurve(progress, duration)[0] ?? 0) - 1) < NEAR);
    }
  });

  test("a share and a speed at the end give the time", (): void => {
    const { duration } = acceptStaged(time({ along: [track(1, {})], pace: { type: "eased", passes: 0.5 }, end: 2 }));
    assert.ok(Math.abs(duration - 1.829 / 2) < 1e-3);
    const both = time({ along: [track(1, {})], pace: { type: "eased", passes: 1 }, end: 2 });
    assert.equal(refuseStaged(both)[0].kind, "conflict");
    assert.ok(Math.abs(endRates(drawn(both))[1] - 2) < NEAR);
  });

  test("a speed at the begin runs out within twice the way", (): void => {
    const slow = (duration: number): IAnswer =>
      time({ along: [track(1, {})], pace: { type: "eased" }, start: 1, duration });
    acceptStaged(slow(2));
    assert.equal(refuseStaged(slow(2.1))[0].kind, "missed");
    // Beyond, the speed at the begin runs out sooner.
    assert.ok(Math.abs(endRates(drawn(slow(2.1)))[0] - 1) < NEAR);
  });

  test("matching end speeds can use the speed limit through both ramps", () => {
    for (const duration of [null, 0.5]) {
      const result = wholeCourse(acceptStaged(time({
        along: [track(1, { speed: 2, acceleration: 1 })],
        pace: { type: "even", ramp: 0.1 }, start: 2, end: 2, duration,
      })));
      assert.ok(Math.abs(result.duration - 0.5) <= 1e-4);
      for (const rate of endRates(result)) assert.ok(Math.abs(rate - 2) < 1e-12);
      assert.ok(Math.abs(evaluateStagedCurve(result.progress, 0.25)[0]! - 0.5) < 1e-4);
    }
  });

  test("short ramps still change speed and coincident switches produce a single knot", () => {
    const along = [track(1, {})];
    const step = acceptStaged(AutoMovieKinematicsEasedStep.shape({ peak: 0.5, meets: { type: "share", share: 1 } }));
    const eased = wholeCourse(acceptStaged(time({
      along, start: 1, duration: 1, pace: { type: "eased", peak: 0.5, passes: 2 * step.bends[0] },
    })));
    assert.deepEqual([...eased.progress.times], [0, 0.5, 1]);
    const result = wholeCourse(acceptStaged(time({ along, pace: { type: "even", ramp: 1 / 4398046511104 }, duration: 1 })));
    for (const rate of endRates(result)) assert.ok(Math.abs(rate) < 1e-12);
    const jerk = wholeCourse(acceptStaged(time({ along: [track(1, { acceleration: 1, jerk: 0x1_00000000_00000000_00000000 })] })));
    assert.ok(Math.abs(jerk.duration - 2) < 1e-6);
    assert.equal(refuseStaged(time({ along, pace: { type: "damped", frequency: 1e-40 } }))[0]!.kind, "range");
    const marks = [{ at: 0, second: 0, rate: 1 }, { at: 0.5, second: 1, rate: null }];
    assert.equal(refuseStaged(time({ along, pace: { type: "keyed" }, marks, duration: 2 }))[0]!.kind, "conflict");
  });

  test("an even way has one speed between its ramps", (): void => {
    const along = [track(10, { speed: 9, acceleration: 9 })];
    const { progress } = acceptStaged(time({ along, pace: { type: "even", ramp: 1 }, duration: 6 }));
    for (const second of [1, 2, 3.5, 5]) {
      let piece = progress.times.length - 2;
      while (progress.times[piece] > second) --piece;
      const [speed, change] = motionAt(straight(10), progress, piece, second - progress.times[piece]);
      assert.ok(Math.abs(speed - 2) < NEAR && Math.abs(change) < NEAR);
    }
    // Two ramps of 0.5 s and a speed of 2 m/s at most: 10 / 2 + 0.5 s.
    const { duration } = acceptStaged(time({ along: [track(10, { speed: 2 })], pace: { type: "even", ramp: 0.5 } }));
    assert.ok(Math.abs(duration - 5.5) < 1e-3);
    assert.equal(refuseStaged(time({ along, pace: { type: "even", ramp: 0 } }))[0].kind, "conflict");
  });

  test("a speed at an end that is above a limit is kept and told, whatever the time", (): void => {
    // 10 m with 0.3 of the way per second at the begin: 3 m/s, and 2 m/s are allowed.
    const along = [track(10, { speed: 2, acceleration: 50 })];
    for (const pace of [{ type: "fastest" }, { type: "even", ramp: 0.5 }, { type: "eased" }] as const) {
      const answer = time({ along, pace, start: 0.3, end: 0.1 });
      assert.equal(refuseStaged(answer)[0]?.kind, "missed");
      const [first, last] = endRates(drawn(answer));
      assert.ok(Math.abs(first - 0.3) < NEAR && Math.abs(last - 0.1) < NEAR);
    }
    const slowly = time({ along, pace: { type: "even", ramp: 0.5 }, start: 0.3, end: 0.1, duration: 1e6 });
    assert.equal(refuseStaged(slowly)[0]?.kind, "missed");
    assert.equal(drawn(slowly).duration, 1e6);
  });

  test("a way halts at a corner, and that is told where no rest is stated", (): void => {
    const corner: IAutoMovieStagedCurve = {
      kind: "place", width: 3, times: Float64Array.of(0, 0.5, 1),
      coefficients: Float64Array.of(0, 8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 8, 0, 0),
    };
    const along = [track(0, { curve: corner, speed: 2, acceleration: 2 })];
    assert.equal(refuseStaged(time({ along }))[0].kind, "conflict");
    assert.ok(Math.abs(drawn(time({ along })).duration - 6) < NEAR);
    // Twice 4 m from rest to rest, 3 s each.
    assert.ok(Math.abs(acceptStaged(time({ along, rests: [{ at: 0.5, seconds: 0 }] })).duration - 6) < NEAR);
  });

  test("a thousand times the size takes the same time", (): void => {
    for (const pace of [{ type: "fastest" }, { type: "eased" }, { type: "damped", frequency: 0.2 }] as const)
      for (const jerk of [null, 40]) {
        const [small, large] = [1, 1000].map((size) => acceptStaged(time({
          pace,
          along: [track(3 * size, { speed: 2 * size, acceleration: 5 * size, braking: 3 * size, jerk: jerk === null ? null : jerk * size })],
        })).duration);
        assert.ok(Math.abs(small - large) < NEAR);
      }
  });

  test("a way without a limit and without a time has no timing", (): void => {
    assert.equal(missStaged(time({ along: [track(3, {})] })).value, null);
    // With a time it has one.
    assert.ok(Math.abs(drawn(time({ along: [track(3, {})], duration: 2 })).duration - 2) < NEAR);
    assert.equal(refuseStaged(time({ along: [track(3, {})] }))[0].kind, "missing");
    assert.equal(refuseStaged(time({ along: [track(3, { speed: 2 })] }))[0].kind, "missing");
    assert.equal(refuseStaged(time({ along: [track(3, {})], pace: { type: "eased" } }))[0].kind, "missing");
    assert.equal(refuseStaged(time({ along: [track(3, {})], pace: { type: "keyed" }, marks: [{ at: 0.5, second: 2, rate: null }] }))[0].kind, "missing");
  });

  test("a change of acceleration on a straight way follows its closed form", (): void => {
    // Four equal parts of 2 s: 16 m = 2 * 1 m/s^3 * (2 s)^3.
    const bare = acceptStaged(time({ along: [track(16, { jerk: 1 })] }));
    assert.ok(Math.abs(bare.duration - 8) < NEAR, `${bare.duration}`);
    assert.deepEqual(bare.tight, { track: 0, by: "jerk" });
    // Way over speed, speed over acceleration, acceleration over its change: 10 + 2 + 0.5 s.
    const full = [track(20, { speed: 2, acceleration: 1, jerk: 2 })];
    assert.ok(Math.abs(acceptStaged(time({ along: full })).duration - 12.5) < NEAR);
    // The ramp up takes 2.25 s, the one down 1.5 s, and what they leave of 20 m is gone at 2 m/s.
    const uneven = [track(20, { speed: 2, acceleration: 1, braking: 2, jerk: 4 })];
    assert.ok(Math.abs(acceptStaged(time({ along: uneven })).duration - 11.875) < NEAR);
    // The same limit in the pace in place of the curve.
    const paced = acceptStaged(time({ along: [track(20, {})], pace: { type: "fastest", speed: 2, acceleration: 1, jerk: 2 } }));
    assert.ok(Math.abs(paced.duration - 12.5) < NEAR);
    const { speed, gain, braking } = reached(full, acceptStaged(time({ along: full, duration: 25 })));
    assert.ok(Math.abs(speed - 0.5) < NEAR && Math.abs(gain - 0.25) < NEAR && Math.abs(braking - 0.25) < NEAR);
    assert.ok(Math.abs(sharpest(full[0].curve, acceptStaged(time({ along: full, duration: 25 }))) - 2 / 8) < NEAR);
  });

  test("a way between two speeds takes any seconds, and what its two ramps exceed is told", (): void => {
    // From 1 m/s to a speed v in half of the time and back is 1 m for v = 2 / T - 1, and the acceleration
    // changes by 16 (1 - v) / T^2: 4.37 in 1.3 s, 4.74 in 1.5 s and 4.39 in 1.8 s. In 3 s it stands between
    // two ramps of 1 s with 4.
    const along = [track(1, { jerk: 4.4 })];
    const pass = (duration: number): IAnswer =>
      time({ along, start: 1, end: 1, duration });
    for (const duration of [1, 1.2, 1.3, 1.8, 3]) {
      const timing = acceptStaged(pass(duration));
      assert.ok(Math.abs(timing.duration - duration) < NEAR);
      assert.ok(sharpest(along[0].curve, timing) <= 4.4 * (1 + KEPT));
      assert.ok(reached(along, timing).slowest >= -1e-9);
      assert.ok(Math.abs((evaluateStagedCurve(timing.progress, duration)[0] ?? 0) - 1) < NEAR);
    }
    const [error] = refuseStaged(pass(1.5));
    assert.ok(error.kind === "missed" && /1\.077/.test(error.reason), error.reason);
    const between = drawn(pass(1.5));
    assert.ok(Math.abs(between.duration - 1.5) < NEAR && endRates(between).every((rate) => Math.abs(rate - 1) < NEAR));
    // Over 10 m the ramps from 1 to 2 m/s and from 2 to rest can each take 4/3 s.
    // Their peak jerk is 4.5 m/s³, so the requested 6 s is feasible.
    const fast = [track(10, { speed: 2, jerk: 50 })];
    const kept = wholeCourse(acceptStaged(time({ along: fast, start: 0.1, duration: 6 })));
    assert.ok(Math.abs(kept.duration - 6) < NEAR);
    const [start, end] = endRates(kept);
    assert.ok(Math.abs(start - 0.1) < NEAR && Math.abs(end) < NEAR);
    assert.ok(sharpest(fast[0].curve, kept) <= 50 * (1 + KEPT));
    assert.ok(reached(fast, kept).speed <= 1 + KEPT);
  });

  test("a place keeps a change of acceleration along its length", (): void => {
    for (const share of [0, 0.9]) {
      const curve = halfCircle(share);
      const along = [track(0, { curve, speed: 2, acceleration: 1, jerk: 2 })];
      const timing = acceptStaged(time({ along }));
      // 10 m: 5 + 2 + 0.5 s, and the limit is kept with a room of one hundredth.
      assert.ok(timing.duration > 7.5 - 1e-3 && timing.duration < 7.5 * 1.01, `${timing.duration}`);
      const { speed, gain, braking } = reached(along, timing);
      assert.ok(Math.max(speed, gain, braking) <= 1 + KEPT);
      assert.ok(sharpest(curve, timing) <= 2 * (1 + 1e-3));
    }
  });

  test("a place is timed together with another curve that has limits", (): void => {
    const along = [
      track(0, { curve: halfCircle(0.6), speed: 2, acceleration: 1 }),
      track(90, { speed: 900, acceleration: 900 }),
    ];
    // The other one is far from its limits, so the place alone decides: 7 s.
    const free = acceptStaged(time({ along }));
    assert.ok(free.duration > 7 - 1e-3 && free.duration < 7 * 1.05, `${free.duration}`);
    const tight = [along[0], track(90, { speed: 10, acceleration: 900 })];
    const slowed = acceptStaged(time({ along: tight }));
    // 90 degrees at 10 degrees/s take 9 s at least.
    assert.ok(slowed.duration > 9 && slowed.duration < 12, `${slowed.duration}`);
    for (const [ways, timing] of [[along, free], [tight, slowed]] as const) {
      const { speed, gain, braking } = reached(ways, timing);
      assert.ok(Math.max(speed, gain, braking) <= 1 + KEPT, `${speed} ${gain} ${braking}`);
    }
  });

  test("a change of acceleration is kept on ways that bend", (): void => {
    // The same 10 m on a straight way take 7.5 s. From 1 m/s two ramps of 1.5 and 2.5 s go
    // 4.75 m and the rest is gone at 2 m/s: 6.625 s. A number that never turns back is such
    // a way, up or down. Beside another curve the course is found by a mean and is slower.
    const other = track(1, { speed: 9, acceleration: 9 });
    for (const [start, best] of [[0, 7.5], [0.15, 6.625]])
      for (const [way, others, most] of [[1, [], 1.01], [-1, [], 1.01], [1, [other], 1.5]] as const) {
        const bent: IAutoMovieStagedCurve = { ...straight(0), coefficients: Float64Array.of(0, (way * 10) / 1.5, (way * 5) / 1.5, 0) };
        const along = [track(0, { curve: bent, speed: 2, acceleration: 1, jerk: 2 }), ...others];
        const timing = acceptStaged(time({ along, start }));
        assert.ok(timing.duration > best - 1e-3 && timing.duration < best * most, `${timing.duration}`);
        assert.ok(Math.abs((timing.progress.coefficients[1] ?? 0) - start) < NEAR);
        const { speed, gain, braking } = reached(along, timing);
        assert.ok(Math.max(speed, gain, braking) <= 1 + KEPT && sharpest(bent, timing) <= 2 * (1 + KEPT));
      }
    const draw = draws(19);
    for (let way = 0; way < 12; ++way) {
      // One cubic each, because no change of acceleration is bounded where a bend jumps.
      const curves = Array.from({ length: 1 + (way % 3) }, () =>
        through("scalar", [0, 1], [[2 * draw() - 1], [2 * draw() - 1]], [[6 * draw() - 3], [6 * draw() - 3]]));
      const limits = curves.map(() => ({ speed: 1 + 3 * draw(), acceleration: 4 + 20 * draw() }));
      const free = acceptStaged(time({ along: curves.map((curve, at) => track(0, { curve, ...limits[at] })) }));
      const soft = curves.map((curve, at) => track(0, { curve, ...limits[at], jerk: 60 }));
      const least = acceptStaged(time({ along: soft }));
      assert.ok(least.duration >= free.duration * 0.97);
      for (const timing of [least, acceptStaged(time({ along: soft, duration: 1.4 * least.duration }))]) {
        const { speed, gain, braking, slowest } = reached(soft, timing);
        assert.ok(Math.max(speed, gain, braking) <= 1 + KEPT, `${way}: ${speed} ${gain} ${braking}`);
        assert.ok(slowest >= -1e-9);
        for (const { curve } of soft) assert.ok(sharpest(curve, timing) <= 60 * (1 + KEPT), `${way}`);
      }
    }
  });

  test("no change of acceleration is promised where a bend jumps or a pace steps", (): void => {
    // The slope goes on at the middle, and its change jumps from 0 to 16.
    const jump = through("scalar", [0, 0.5, 1], [[0], [2], [6]], [[4], [4], [12]]);
    const limits = { speed: 5, acceleration: 9, jerk: 50 };
    const along = [track(0, { curve: jump, ...limits })];
    // Alone the number is timed over what it has gone, where nothing jumps.
    const alone = acceptStaged(time({ along }));
    const { speed, gain, braking } = reached(along, alone);
    assert.ok(Math.max(speed, gain, braking) <= 1 + KEPT && sharpest(jump, alone) <= 50 * (1 + KEPT));
    // Otherwise the way is timed without that limit, and keeps the others.
    const beside = [...along, track(1, { speed: 9, acceleration: 99 })];
    for (const answer of [time({ along: beside }), time({ along, pace: { type: "eased" } })]) {
      assert.deepEqual(refuseStaged(answer).map(({ kind }) => kind), ["conflict"]);
      const kept = reached(along, drawn(answer));
      assert.ok(Math.max(kept.speed, kept.gain, kept.braking) <= 1 + KEPT);
    }
    acceptStaged(time({ along, rests: [{ at: 0.5, seconds: 0 }] }));
    // Out of a pause the acceleration of a keyed way steps.
    const pause = { along: [track(6, limits)], pace: { type: "keyed" }, duration: 9, marks: [{ at: 0.5, second: 4, rate: null }], rests: [{ at: 0.5, seconds: 1 }] } as const;
    assert.equal(refuseStaged(time(pause))[0].kind, "conflict");
    assert.equal(drawn(time(pause)).duration, 9);
    acceptStaged(time({ ...pause, along: [track(6, { ...limits, jerk: null })] }));
  });

  test("a damped way comes near its end and never passes it", (): void => {
    const along = [track(1, {})];
    const near = (props: Partial<AutoMovieKinematicsPathTiming.IProps>): IAnswer =>
      time({ along, pace: { type: "damped", frequency: 0.5 }, ...props });
    const timing = acceptStaged(near({}));
    // At 0.5 Hz the natural frequency is pi per second, and 2 / e of the way is left after 1 / pi s.
    assert.ok(Math.abs((evaluateStagedCurve(timing.progress, 1 / Math.PI)[0] ?? 0) - (1 - 2 / Math.E)) < 2e-4);
    assert.ok(Math.abs((evaluateStagedCurve(timing.progress, timing.duration)[0] ?? 0) - 1) < NEAR);
    assert.ok(reached(along, timing).slowest >= -1e-9);
    // With more time it waits at the end, and in less it cannot be there.
    const late = acceptStaged(near({ duration: timing.duration + 2 })).progress;
    for (const second of [timing.duration + 0.5, timing.duration + 2]) assert.ok(Math.abs((evaluateStagedCurve(late, second)[0] ?? 0) - 1) < NEAR);
    assert.equal(refuseStaged(near({ duration: 1 }))[0].kind, "missed");
    assert.equal(drawn(near({ duration: 1 })).duration, 1);
    // Faster than pi per second it would pass the end.
    const fast = acceptStaged(near({ start: 3 }));
    assert.ok(fast.progress.coefficients[1] === 3 && reached(along, fast).slowest >= -1e-9);
    assert.equal(refuseStaged(near({ start: 3.2 }))[0].kind, "missed");
    assert.ok(Math.abs(endRates(drawn(near({ start: 3.2 })))[0] - 3.2) < NEAR);
    assert.equal(refuseStaged(near({ end: 1 }))[0].kind, "conflict");
    assert.ok(Math.abs(endRates(drawn(near({ end: 1 })))[1] - 1) < NEAR);
    // From rest its greatest speed is pi / e = 1.156 m/s.
    acceptStaged(near({ along: [track(1, { speed: 1.17 })] }));
    assert.equal(refuseStaged(near({ along: [track(1, { speed: 1.14 })] }))[0].kind, "missed");
  });

  test("a train that is at one place at two seconds stands there between them", (): void => {
    const along = [track(400, {})];
    const { progress, duration } = acceptStaged(time({
      along, pace: { type: "keyed" }, duration: 30,
      marks: [{ at: 0.5, second: 10, rate: null }, { at: 0.5, second: 20, rate: null }],
    }));
    assert.ok(Math.abs(duration - 30) < NEAR);
    for (let second = 0; second <= 20; second += 0.25) assert.ok((evaluateStagedCurve(progress, second)[0] ?? 1) <= 0.5 + NEAR);
    for (const second of [10, 13, 20]) {
      assert.ok(Math.abs((evaluateStagedCurve(progress, second)[0] ?? 0) - 0.5) < NEAR);
      assert.ok(Math.abs(evaluateStagedCurve(progress, second, 1)[0] ?? 1) < NEAR);
    }
  });

  test("marks are passed with the least squared acceleration", (): void => {
    const pass = (props: Partial<AutoMovieKinematicsPathTiming.IProps>): IAnswer =>
      time({ along: [track(6, {})], pace: { type: "keyed" }, ...props });
    const third = 1 / 3;
    const even = acceptStaged(pass({
      start: third, end: third, duration: 3, marks: [{ at: third, second: 1, rate: null }, { at: 2 * third, second: 2, rate: null }],
    }));
    for (let second = 0; second <= 3; second += 0.125) assert.ok(Math.abs((evaluateStagedCurve(even.progress, second, 1)[0] ?? 0) - third) < NEAR);
    // The cubic spline through 0, 1/2, 1 at 0, 1, 2 s from rest to rest has 3/4 per second in the middle.
    const half = { at: 0.5, second: 1, rate: null };
    const spline = acceptStaged(pass({ marks: [half, { at: 1, second: 2, rate: null }] }));
    assert.ok(Math.abs(spline.duration - 2) < NEAR && Math.abs((evaluateStagedCurve(spline.progress, 1, 1)[0] ?? 0) - 0.75) < NEAR);
    // Three times the mean of 1/2 per second is the most without a way back.
    assert.ok(Math.abs((evaluateStagedCurve(acceptStaged(pass({ duration: 2, marks: [{ ...half, rate: 1.5 }] })).progress, 1, 1)[0] ?? 0) - 1.5) < NEAR);
    const faster = pass({ duration: 2, marks: [{ ...half, rate: 1.6 }] });
    assert.equal(refuseStaged(faster)[0].kind, "conflict");
    const met = drawn(faster).progress;
    assert.ok(Math.abs((evaluateStagedCurve(met, 1)[0] ?? 0) - 0.5) < NEAR && Math.abs((evaluateStagedCurve(met, 1, 1)[0] ?? 0) - 1.6) < NEAR);
    // From 1/2 per second at the last mark the other half takes at most 3 s.
    assert.ok(Math.abs((acceptStaged(pass({ duration: 3, marks: [{ ...half, rate: 0.5 }] })).most ?? 0) - 4) < NEAR);
    assert.equal(refuseStaged(pass({ duration: 4.1, marks: [{ ...half, rate: 0.5 }] }))[0].kind, "missed");
    // The mark at the end and the time of the way are one number.
    assert.equal(refuseStaged(pass({ duration: 3, marks: [{ at: 1, second: 2, rate: null }] }))[0].kind, "conflict");
    // The stated time stays, for longer and for shorter ones than that of the mark.
    for (const duration of [3, 1.5]) assert.equal(drawn(pass({ duration, marks: [half, { at: 1, second: 2, rate: null }] })).duration, duration);
    const back = pass({ duration: 3, marks: [half, { at: 0.4, second: 2, rate: null }] });
    assert.equal(refuseStaged(back)[0].kind, "conflict");
    // Another pace has its own law for every place. The stated second counts more.
    const eased = pass({ pace: { type: "eased" }, duration: 3, marks: [half] });
    assert.equal(refuseStaged(eased)[0].kind, "conflict");
    for (const answer of [back, eased]) assert.ok(Math.abs((evaluateStagedCurve(drawn(answer).progress, 1)[0] ?? 0) - 0.5) < NEAR);
  });

  test("a keyed way pauses where it rests and keeps its limits behind the last mark", (): void => {
    const pause = acceptStaged(time({
      along: [track(6, {})], pace: { type: "keyed" }, duration: 8,
      marks: [{ at: 0.5, second: 2, rate: null }], rests: [{ at: 0.25, seconds: 0.5 }, { at: 0.5, seconds: 3 }],
    })).progress;
    for (const second of [2, 3.3, 5]) assert.ok(Math.abs((evaluateStagedCurve(pause, second)[0] ?? 0) - 0.5) < NEAR);
    // Two equal parts of (2 - 0.5) / 2 s stand on both sides of the first rest.
    for (const second of [0.75, 1, 1.25]) assert.ok(Math.abs((evaluateStagedCurve(pause, second)[0] ?? 0) - 0.25) < NEAR);

    const along = [track(10, { speed: 2, acceleration: 3 })];
    const asked = { along, pace: { type: "keyed" }, marks: [{ at: 0.5, second: 4, rate: null }] } as const;
    const timing = acceptStaged(time(asked));
    const { speed, gain, braking } = reached(along, timing);
    assert.ok(Math.max(speed, gain, braking) <= 1 + KEPT && Math.max(speed, gain, braking) > 0.99);
    assert.equal(refuseStaged(time({ ...asked, duration: timing.duration - 0.1 }))[0].kind, "missed");
    // 5 m in 1 s from rest need more than 2 m/s, whatever comes behind.
    const hurried = time({ ...asked, marks: [{ at: 0.5, second: 1, rate: null }] });
    assert.equal(refuseStaged(hurried)[0].kind, "missed");
    assert.ok(Math.abs((evaluateStagedCurve(drawn(hurried).progress, 1)[0] ?? 0) - 0.5) < NEAR);
  });

  test("a curve that comes again is timed like one that is written out", (): void => {
    const pass: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1, times: Float64Array.of(0, 0.5), coefficients: Float64Array.of(0, 10, 0, 0),
      repeats: { count: 2, rise: Float64Array.of(5) },
    };
    assert.ok(Math.abs(acceptStaged(time({ along: [track(0, { curve: pass, speed: 2, acceleration: 1 })] })).duration - 7) < NEAR);
  });

  test("a hinge, an arm and a rail are timed by one law", (): void => {
    // A hinge that turns by 90 degrees with 30 degrees/s and 60 degrees/s^2.
    const hinge = [track(90, { speed: 30, acceleration: 60 })];
    assert.ok(Math.abs(acceptStaged(time({ along: hinge })).duration - 3.5) < NEAR);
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
    assert.ok(Math.abs(rail.duration - 30) < NEAR);
  });
});

describe("A number that changes at a stated speed", (): void => {
  const even = (speed: number): IAutoMovieStagedCurve => ({
    kind: "scalar", width: 1, times: Float64Array.of(1, 5), coefficients: Float64Array.of(speed, 0, 0, 0),
  });
  const integrate = (props: Partial<AutoMovieKinematicsPathTiming.IRated>): AutoMovieKinematicsPathTiming.IIntegrated =>
    AutoMovieKinematicsPathTiming.integrate({ rate: even(90), interval: { start: 1, end: 5 }, ramp: 0, value: 0, speed: 0, tolerance: 1e-6, ...props });
  const at = (curve: IAutoMovieStagedCurve, second: number, order: 0 | 1 = 0): number => evaluateStagedCurve(curve, second, order)[0];
  const close = (actual: number, expected: number, within: number = NEAR): void =>
    assert.ok(Math.abs(actual - expected) <= within, `${actual} instead of ${expected}`);

  test("without a ramp it goes evenly from the value that is there", (): void => {
    const curve = integrate({ value: 10 });
    assert.deepEqual(curve.times, Float64Array.of(1, 5));
    close(at(curve, 1), 10);
    close(at(curve, 3), 190);
    close(at(curve, 5, 1), 90);
  });

  test("an initial value and an even rate give the stated channel through full and clipped ramps", () => {
    const interval = { start: 0, end: 4 };
    const rate = { ...even(8), times: Float64Array.of(0, 4) };
    for (const [ramp, tolerance, knots] of [[0, 0, 2], [1, 0, 4], [1, Number.MIN_VALUE, 4], [1, 0.01, 8]] as const) {
      const curve = integrate({ interval, rate, ramp, tolerance, value: 7 });
      assert.equal(curve.times.length, knots);
      assert.deepEqual(curve.findings.map(({ kind, value }) => [kind, value]),
        ramp === 0 || tolerance === 0.01 ? [] : [[tolerance === 0 ? "missing" : "missed", tolerance]]);
      for (const [second, value] of [7, 11, 19, 27, 31].entries()) {
        assert.equal(at(curve, second), ramp === 0 ? 7 + 8 * second : value);
        const speed = ramp && (second === 0 || second === 4) ? 0 : 8;
        close(at(curve, second, 1), speed, ramp ? 8 * Number.EPSILON : 0);
      }
    }
    const short = integrate({ interval, rate, ramp: 3, tolerance: 0, value: 7 });
    assert.deepEqual(short.findings.map(({ kind, value }) => [kind, value]), [["missed", 3], ["missing", 0]]);
    assert.deepEqual(short.times, Float64Array.of(0, 2, 4));
    assert.equal(at(short, 4), 23);
    assert.equal(at(short, 4, 1), 0);
  });

  test("zero allowance keeps exact integrals and reports only quartic errors", (): void => {
    const straight = integrate({ rate: even(8), value: 7, tolerance: 0 });
    assert.deepEqual(straight.findings, []);
    assert.deepEqual(straight.times, Float64Array.of(1, 5));
    assert.deepEqual(straight.coefficients, Float64Array.of(7, 8, 0, 0));
    assert.equal(at(straight, 5), 39);
    const squared = integrate({ rate: { ...even(0), coefficients: Float64Array.of(0, 0, 3, 0) }, tolerance: 0 });
    assert.deepEqual(squared.findings, []);
    assert.deepEqual(squared.coefficients, Float64Array.of(0, 0, 0, 1));
    const ramped = integrate({ rate: even(8), ramp: 1, value: 7, tolerance: 0 });
    assert.deepEqual(ramped.findings.map(({ kind, value }) => [kind, value]), [["missing", 0]]);
    assert.deepEqual(ramped.times, Float64Array.of(1, 2, 4, 5));
    // The first ramp integrates 8(3u² − 2u³). Its exact midpoint is 7.75.
    assert.equal(at(ramped, 1.5) - 7.75, 0.25);
    assert.match(ramped.findings[0]!.reason, /0\.25/);
    for (const [second, position, speed] of [[1, 7, 0], [2, 11, 8], [4, 27, 8], [5, 31, 0]] as const) {
      assert.equal(at(ramped, second), position);
      assert.equal(at(ramped, second, 1), speed);
    }
  });

  test("unrepresentable subdivisions keep the interval and name the requested error", (): void => {
    for (const tolerance of [Number.MIN_VALUE, 1e-280]) {
      const ramped = integrate({ rate: even(8), ramp: 1, tolerance });
      assert.deepEqual(ramped.times, Float64Array.of(1, 2, 4, 5));
      assert.deepEqual(ramped.findings.map(({ kind, value }) => [kind, value]), [["missed", tolerance]]);
      assert.equal(at(ramped, 5), 24);
      assert.equal(at(ramped, 5, 1), 0);
    }
    const reachable = integrate({ rate: even(8), ramp: 1, tolerance: 0.01 });
    assert.deepEqual(reachable.findings, []);
    assert.equal(reachable.times.length, 8);
    for (let step = 0; step <= 100; ++step) {
      const u = step / 100;
      close(at(reachable, 1 + u), 8 * u * u * u * (1 - u / 2), 0.01);
    }
    const short = integrate({ rate: even(8), ramp: 3, tolerance: 0 });
    assert.deepEqual(short.findings.map(({ kind, value }) => [kind, value]), [["missed", 3], ["missing", 0]]);
    assert.deepEqual(short.times, Float64Array.of(1, 3, 5));
    assert.equal(at(short, 5), 16);
  });

  test("a coarse clock keeps its one representable interior knot", (): void => {
    // Binary64 has one second between adjacent numbers just above 2^52.
    const start: number = 1 / Number.EPSILON;
    const end: number = start + 2;
    const rate: IAutoMovieStagedCurve = {
      ...even(0), times: Float64Array.of(start, end), coefficients: Float64Array.of(0, 0, 6, -2),
    };
    const split = integrate({ rate, interval: { start, end }, tolerance: 0.125 });
    assert.deepEqual(split.findings, []);
    assert.deepEqual(split.times, Float64Array.of(start, start + 1, end));
    assert.equal(at(split, start + 1), 1.5);
    assert.equal(at(split, end), 8);
    const finer = integrate({ rate, interval: { start, end }, tolerance: 0.01 });
    assert.deepEqual(finer.findings.map(({ kind, value }) => [kind, value]), [["missed", 0.01]]);
    assert.deepEqual(finer.times, Float64Array.of(start, end));
    assert.equal(at(finer, end), 8);
  });

  test("a ramp goes over from the speed that is there, and to rest at the end", (): void => {
    const curve = integrate({ ramp: 1, speed: 30 });
    // Half way of a ramp the speed is the middle one, so a ramp covers the mean of both speeds.
    close(at(curve, 5), 60 + 180 + 45);
    for (const [second, speed] of [[1, 30], [2, 90], [3, 90], [4, 90], [5, 0]] as const) close(at(curve, second, 1), speed);
  });

  test("a ramp of more than half of the time counts as half of it", (): void => {
    const curve = integrate({ ramp: 9 });
    close(at(curve, 3, 1), 90);
    close(at(curve, 5), 180);
    close(at(curve, 5, 1), 0);
  });

  test("it turns back with its speed, and a value at the begin only moves it", (): void => {
    const [forth, back] = [integrate({ ramp: 1 }), integrate({ rate: even(-90), ramp: 1, value: 7 })];
    for (const second of [1, 1.3, 2.7, 4.9, 5]) close(at(forth, second) + at(back, second), 7);
  });

  test("a speed that changes as a cubic is met within any tolerance, and exactly at the knots", (): void => {
    // From 0 to 80 over 4 s, from rest to rest: 80(3x² - 2x³), whose integral is 320(x³ - x⁴/2).
    const rate: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times: Float64Array.of(1, 5), coefficients: Float64Array.of(0, 0, 15, -2.5) };
    const exact = (second: number): number => {
      const x = (second - 1) / 4;
      return 320 * (x ** 3 - x ** 4 / 2);
    };
    let before: number = 0;
    for (const tolerance of [100, 1, 1e-2, 1e-4]) {
      const curve = integrate({ rate, tolerance });
      for (const second of curve.times) close(at(curve, second), exact(second));
      for (let step: number = 0; step <= 1000; ++step) close(at(curve, 1 + step / 250), exact(1 + step / 250), tolerance);
      assert.ok(curve.times.length >= before);
      before = curve.times.length;
    }
    // 2.5 · 4⁴ / 64 = 10 without a cut, so 1 needs two parts and 0.0001 eighteen.
    assert.equal(integrate({ rate, tolerance: 100 }).times.length, 2);
    assert.equal(integrate({ rate, tolerance: 1 }).times.length, 3);
    assert.equal(before, 19);
  });

  test("integration preserves exact values and error bounds across speed, value, and time magnitudes", (): void => {
    for (const [valueScale, timeScale] of [[1e-3, 0.1], [1e3, 100]] as const) {
      const speedScale = valueScale / timeScale;
      const start = 1 * timeScale;
      const span = 4 * timeScale;
      const end = start + span;
      // Cubic rate speedScale * 80 * (3x^2 - 2x^3) on [start, end]; exact integral = valueScale * 320 * (x^3 - x^4 / 2).
      const rate: IAutoMovieStagedCurve = {
        kind: "scalar",
        width: 1,
        times: Float64Array.of(start, end),
        coefficients: Float64Array.of(
          0,
          0,
          (speedScale * 240) / (span * span),
          (-speedScale * 160) / (span * span * span),
        ),
      };
      const offset = 7 * valueScale;
      const tolerance = 1e-3 * valueScale;
      const curve = AutoMovieKinematicsPathTiming.integrate({
        rate,
        interval: { start, end },
        ramp: 0,
        value: offset,
        speed: 0,
        tolerance,
      });
      const exact = (second: number): number => {
        const x = (second - start) / span;
        return offset + valueScale * 320 * (x * x * x - (x * x * x * x) / 2);
      };
      for (const second of curve.times) close(at(curve, second), exact(second), 1e-9 * valueScale);
      for (let step = 0; step <= 40; ++step) {
        const t = start + (span * step) / 40;
        close(at(curve, t), exact(t), tolerance * 1.01);
      }
    }
  });

  test("integrate scans sorted knots in one pass across N=16 and 2N=32 without filter copies and preserves edit/restore parity", (): void => {
    for (const count of [16, 32]) {
      const knotTimes = Float64Array.from({ length: count + 1 }, (_, i) => i);
      const coeffs = new Float64Array(4 * count);
      for (let p: number = 0; p < count; ++p) {
        coeffs[4 * p] = 2 + (p % 3);
        coeffs[4 * p + 1] = 0.5;
      }
      let filterCalls: number = 0;
      const countedTimes = new Proxy(knotTimes, {
        get(target, prop) {
          if (prop === "filter") ++filterCalls;
          const value = Reflect.get(target, prop, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
      const rate: IAutoMovieStagedCurve = {
        kind: "scalar",
        width: 1,
        times: countedTimes,
        coefficients: coeffs,
      };
      const initial = AutoMovieKinematicsPathTiming.integrate({
        rate,
        interval: { start: 0, end: count },
        ramp: 0,
        value: 0,
        speed: 0,
        tolerance: 0,
      });
      assert.equal(filterCalls, 0);
      assert.equal(initial.findings.length, 0);
      assert.equal(initial.times.length, count + 1);

      const editedCoeffs = coeffs.slice();
      editedCoeffs[4] = 9;
      const edited = AutoMovieKinematicsPathTiming.integrate({
        rate: { ...rate, times: knotTimes, coefficients: editedCoeffs },
        interval: { start: 0, end: count },
        ramp: 0,
        value: 0,
        speed: 0,
        tolerance: 0,
      });
      assert.notDeepEqual(edited.coefficients, initial.coefficients);
      const restored = AutoMovieKinematicsPathTiming.integrate({
        rate: { ...rate, times: knotTimes, coefficients: coeffs },
        interval: { start: 0, end: count },
        ramp: 0,
        value: 0,
        speed: 0,
        tolerance: 0,
      });
      assert.deepEqual(restored, initial);
    }
  });

  test("time skips cubicRange corner scans on smooth multi-piece curves and flags scalable rest-to-rest timings", (): void => {
    const buildCurve = (pieces: number, corner: boolean): IAutoMovieStagedCurve => {
      const knots = Array.from({ length: pieces + 1 }, (_, i) => i / pieces);
      const coeffs = new Float64Array(4 * pieces);
      for (let p: number = 0; p < pieces; ++p) {
        const slope = corner && p >= pieces / 2 ? 2 : 1;
        const startVal = corner && p >= pieces / 2
          ? 0.5 + 2 * (p / pieces - 0.5)
          : p / pieces;
        coeffs[4 * p] = startVal;
        coeffs[4 * p + 1] = slope;
      }
      return {
        kind: "scalar",
        width: 1,
        times: Float64Array.from(knots),
        coefficients: coeffs,
      };
    };
    const countReads = (pieces: number, corner: boolean): { readonly reads: number; readonly scales: boolean | undefined; readonly duration: number; readonly progress: IAutoMovieStagedCurve } => {
      const base = buildCurve(pieces, corner);
      let reads: number = 0;
      const curve = {
        ...base,
        coefficients: new Proxy(base.coefficients, {
          get(target, prop) {
            if (typeof prop === "string" && prop !== "length" && /^\d+$/.test(prop)) ++reads;
            const value = Reflect.get(target, prop, target);
            return typeof value === "function" ? value.bind(target) : value;
          },
        }),
      };
      let alongMapCalls: number = 0;
      const along = new Proxy(
        [{ curve, speed: 1, acceleration: 2, braking: null, jerk: null, limit: null }],
        {
          get(target, prop, receiver) {
            if (prop === "map") ++alongMapCalls;
            return Reflect.get(target, prop, receiver);
          },
        },
      );
      const answer = AutoMovieKinematicsPathTiming.time({
        along,
        pace: { type: "eased" },
        start: 0,
        end: 0,
        duration: null,
        marks: [],
        rests: [],
        tolerance: 1e-4,
      });
      assert.equal(alongMapCalls, 0);
      const timing = answer.success ? answer.value : answer.value!;
      return { reads, scales: timing.scales, duration: timing.duration, progress: timing.progress };
    };
    const s16 = countReads(16, false);
    const s32 = countReads(32, false);
    const sharp16 = countReads(16, true);
    const sharp32 = countReads(32, true);
    assert.equal(s16.scales, true);
    assert.equal(s32.scales, true);
    assert.ok(s16.reads < sharp16.reads, `pieces=16: smooth ${s16.reads} < sharp ${sharp16.reads}`);
    assert.ok(s32.reads < sharp32.reads, `pieces=32: smooth ${s32.reads} < sharp ${sharp32.reads}`);
    // Smooth coefficient read count grows linearly from N=16 to 2N=32.
    assert.ok(s32.reads <= s16.reads * 2.3, `s16=${s16.reads}, s32=${s32.reads}`);

    // Scalable rest-to-rest timing scales proportionally to longer durations (2x duration) and matches edit/restore parity.
    const baseCurve = buildCurve(16, false);
    const scaled = acceptStaged(AutoMovieKinematicsPathTiming.time({
      along: [{ curve: baseCurve, speed: 1, acceleration: 2, braking: null, jerk: null, limit: null }],
      pace: { type: "eased" },
      start: 0,
      end: 0,
      duration: 2 * s16.duration,
      marks: [],
      rests: [],
      tolerance: 1e-4,
    }));
    close(scaled.duration, 2 * s16.duration, 1e-9);
    for (const share of [0.1, 0.35, 0.5, 0.8])
      close(at(scaled.progress, share * scaled.duration), at(s16.progress, share * s16.duration), 1e-9);
    const restored = acceptStaged(AutoMovieKinematicsPathTiming.time({
      along: [{ curve: baseCurve, speed: 1, acceleration: 2, braking: null, jerk: null, limit: null }],
      pace: { type: "eased" },
      start: 0,
      end: 0,
      duration: null,
      marks: [],
      rests: [],
      tolerance: 1e-4,
    }));
    assert.deepEqual(restored.progress, s16.progress);
  });
});
