import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedMoment,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { shareWeights } from "../internal/moment-times/shareWeights";
import { acceptStaged } from "../internal/test/acceptStaged";
import { missStaged } from "../internal/test/missStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsMomentTimes } from "./AutoMovieKinematicsMomentTimes";

const moment = (second: number | null = null): IAutoMovieResolvedMoment => ({ statement: null, side: "at", second, between: null, shift: 0 });
const bound = (
  from: number, to: number, least: number, most: number, prefers: number | null = null,
): IAutoMovieResolvedDuration => ({ from, to, least, most, prefers, statement: { path: [`${from}-${to}`], passes: [] }, limit: null });

/** Random networks that are compared with the plain method. */
const NETWORKS = 200;

describe("Seconds of all moments", (): void => {
  const solve = (
    moments: readonly IAutoMovieResolvedMoment[],
    durations: readonly IAutoMovieResolvedDuration[],
    events: readonly AutoMovieKinematicsMomentTimes.IEvent[] = [],
    wanted: readonly AutoMovieKinematicsMomentTimes.IWanted[] = [],
  ): IAutoMovieStagingResult<AutoMovieKinematicsMomentTimes.ITimes, AutoMovieKinematicsMomentTimes.ITimes> =>
    AutoMovieKinematicsMomentTimes.solve({ moments, durations, tolerance: 1e-3, events, wanted, cuts: [] });
  const near = (actual: ArrayLike<number>, expected: readonly number[]): void =>
    expected.forEach((second, index) => assert.ok(index < actual.length && Math.abs(actual[index]! - second) < 1e-3, `${index}`));
  /** The moments that come, each with its second. */
  const come = (seconds: Float64Array): readonly (readonly [moment: number, second: number])[] =>
    [...seconds.entries()].filter(([, second]) => second < Infinity);
  /** These moments never come, and every other one does. */
  const gone = (seconds: Float64Array, which: readonly number[]): void =>
    assert.deepEqual([...seconds.keys()].filter((at) => seconds[at] === Infinity), which);

  for (const [start, step] of [[0, 1e-110], [2 ** 42, 1 / 1024]] as const)
    test.each([16, 32])(`a clock from ${start} keeps %i distinct ties and their end`, (count) => {
      const moments = [moment(0), moment(), moment(0), ...Array.from({ length: count }, () => moment())];
      const durations = [bound(3, 1, 0, 0)];
      for (let i = 0; i < count; ++i) {
        const at = start + (count - i) * step;
        durations.push(bound(2, i + 3, at, at), bound(i + 3, 1, 0, Infinity));
      }
      let reads = 0;
      const watched = durations.map((duration) => ({
        ...duration,
        get least() { ++reads; return duration.least; },
      }));
      const answer = solve(moments, watched);
      if (start === 0) acceptStaged(answer);
      else assert.deepEqual(missStaged(answer).errors.map(({ kind }) => kind), ["range"]);
      const { seconds } = answer.value;
      assert.equal(seconds[1], start + count * step);
      for (let i = 0; i < count; ++i) assert.equal(seconds[i + 3], start + (count - i) * step);
      assert.ok(reads >= count && reads <= 128 * count, String(reads));
    });

  test("a preferred duration is met when the bounds allow it", (): void => {
    const { seconds, missed } = acceptStaged(solve(
      [moment(0), moment(), moment()], [bound(0, 2, 0.4, 3, 1.2), bound(2, 1, 0.5, Infinity)],
    ));
    near(seconds, [0, 1.7, 1.2]);
    assert.equal(missed.length, 0);
  });

  test("a time that the poses decide takes the place of that of the measured case", (): void => {
    const frame: IAutoMovieResolvedFrameFixed = { type: "fixed", body: -1, link: -1, site: -1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
    const reach: IAutoMovieResolvedDuration = { ...bound(0, 1, 0, Infinity), prefers: { type: "reach", frame, to: frame, distance: 0.2, seconds: 0.5, power: 0.25 } };
    near(acceptStaged(solve([moment(0), moment()], [reach])).seconds, [0, 0.5]);
    near(acceptStaged(solve([moment(0), moment()], [reach], [], [{ duration: 0, seconds: 1 }])).seconds, [0, 1]);
  });

  test("a bound stands above a preference, and the miss is stated", (): void => {
    const durations = [bound(0, 2, 0, Infinity, 1), bound(2, 1, 0, Infinity, 1), bound(0, 1, 3, 3)];
    const { seconds, missed } = acceptStaged(solve([moment(0), moment(), moment()], durations));
    near(seconds, [0, 3, 1.5]);
    assert.deepEqual(missed.map((miss) => miss.duration), [0, 1]);
    missed.forEach((miss) => assert.ok(Math.abs(miss.by - 0.5) < 1e-3));
  });

  test("contradicting bounds are named as one ring, and the last of them is missed by what the others need", (): void => {
    const { value: { seconds, unmet }, errors } = missStaged(solve(
      [moment(0), moment(), moment()], [bound(0, 2, 2, Infinity), bound(2, 1, 2, Infinity), bound(0, 1, 0, 3), bound(0, 1, 0, 9)],
    ));
    near(seconds, [0, 4, 2]);
    assert.deepEqual([...unmet], [2]);
    assert.equal(errors.length, 1);
    assert.equal(errors[0]?.kind, "conflict");
    for (const name of ["0-2", "2-1", "0-1"]) assert.ok(errors[0]?.reason.includes(name));
  });

  test("a limit gives way first, then the end of the staging, then what is stated last", (): void => {
    const inside = (from: number): IAutoMovieResolvedDuration => ({ ...bound(from, 1, 0, Infinity), statement: null });
    // Two movements of 1 s in a staging of 1.5 s: a limit of the second one is exceeded, so it ends in time.
    const pressed = missStaged(solve(free(2, 1.5), [bound(0, 2, 1, 1), limited(2, 3, 1), inside(2), inside(3)])).value;
    near(pressed.seconds, [0, 1.5, 1, 1.5]);
    assert.deepEqual([...pressed.unmet], [1]);
    // When the second is stated itself, it goes on after the end.
    near(missStaged(solve(free(2, 1.5), [bound(0, 2, 1, 1), bound(2, 3, 1, 1), inside(2), inside(3)])).value.seconds, [0, 1.5, 1, 2]);
    // What was found without a limit gives way too, and of two found ones the later.
    const found = (declared: number): readonly number[] =>
      [...missStaged(AutoMovieKinematicsMomentTimes.solve({
        moments: free(1, 1), durations: [inside(2), bound(0, 2, 2, Infinity), bound(0, 2, 3, Infinity)], declared, tolerance: 1e-3, events: [], wanted: [], cuts: [],
      })).value.unmet];
    assert.deepEqual([found(1), found(3)], [[1, 2], [0]]);
    // A movement whose limit needs 1 s gets the 0.4 s that are stated, wherever its row stands.
    for (const rows of [[limited(2, 3, 1), bound(2, 3, 0.4, 0.4)], [bound(2, 3, 0.4, 0.4), limited(2, 3, 1)]]) {
      const { value: { seconds, hurried }, errors } = missStaged(solve(free(2), [bound(0, 2, 1, 1), ...rows]));
      near(seconds, [0, 0, 1, 1.4]);
      assert.equal(hurried.length, 0);
      assert.ok(errors.length === 1 && Math.abs(Number(errors[0]!.value) - 0.6) < 1e-3);
    }
    // No wish is met at the cost of a bound that was left out.
    near(missStaged(solve(free(1), [bound(0, 2, 2, Infinity, 5), bound(0, 2, 0, 1)])).value.seconds, [0, 0, 2]);
  });

  test("a limit that is found later never costs an earlier one", (): void => {
    // 3 s for two movements: the first two limits fit, and each further one is the one that goes.
    const known = [bound(0, 1, 3, 3), limited(0, 2, 1), limited(2, 1, 1.5)];
    assert.deepEqual([...acceptStaged(solve(free(1), known)).unmet], []);
    assert.deepEqual([...missStaged(solve(free(1), [...known, limited(0, 2, 2)])).value.unmet], [3]);
    assert.deepEqual([...missStaged(solve(free(1), [...known, limited(0, 2, 2), limited(2, 1, 2.5)])).value.unmet], [3, 4]);
    assert.deepEqual([...acceptStaged(solve(free(1), [...known, limited(2, 1, 1.9)])).unmet], []);
  });

  test("a second that is stated before the begin is kept and named", (): void => {
    const { value: { seconds }, errors } = missStaged(solve([...free(1), moment(-1)], [bound(3, 2, 1.5, 1.5)]));
    near(seconds, [0, 0, 0.5, -1]);
    assert.ok(errors.length === 1 && errors[0]!.kind === "conflict" && errors[0]!.reason.includes("moment 3 is stated at -1 s"));
  });

  test("a ring that misses less than the tolerance is no contradiction", (): void => {
    acceptStaged(solve([moment(0), moment(), moment()], [bound(0, 2, 0.1, 0.1), bound(2, 1, 0.2, 0.2), bound(0, 1, 0.3000001, 0.3000001)]));
  });

  test("what waits for an event that never comes does not happen", (): void => {
    const { seconds } = acceptStaged(solve(
      [moment(0), moment(4), moment(), moment()], [bound(2, 3, 1, 1)], [{ moment: 2, second: null }],
    ));
    gone(seconds, [2, 3]);
    assert.equal(seconds[1], 4);
  });

  test("the order of the durations changes no second", (): void => {
    const durations = [bound(0, 2, 0.2, 2, 1), bound(2, 3, 0.1, 1, 0.4), bound(3, 1, 0, 5, 2), bound(0, 1, 3, 3.1)];
    const moments = [moment(0), moment(), moment(), moment()];
    const first = acceptStaged(solve(moments, durations)).seconds;
    near(acceptStaged(solve(moments, [...durations].reverse())).seconds, [...first]);
  });

  /** Moments without a second behind the two ends of the staging. */
  const free = (count: number, end: number | null = null): IAutoMovieResolvedMoment[] =>
    [moment(0), moment(end), ...Array.from({ length: count }, () => moment())];
  const limited = (from: number, to: number, least: number, prefers: number | null = null): IAutoMovieResolvedDuration => ({
    ...bound(from, to, least, Infinity, prefers),
    limit: { type: "limit", body: "crane", part: "boom", field: "speed", limit: { value: 1, unit: "deg/s" } },
  });

  test("a rhythm that is pressed keeps its shape", (): void => {
    const rhythm = [bound(0, 2, 0, Infinity, 0.5), bound(2, 3, 0, Infinity, 0.25), bound(3, 1, 0, Infinity, 0.25)];
    near(acceptStaged(solve(free(2, 1.2), rhythm)).seconds, [0, 1.2, 0.6, 0.9]);
    near(acceptStaged(solve(free(2, 0.8), rhythm)).seconds, [0, 0.8, 0.4, 0.6]);
  });

  test("the greatest miss in proportion is least, then the next greatest", (): void => {
    const { seconds, missed } = acceptStaged(solve(
      free(2, 4.5), [bound(0, 2, 0, Infinity, 1), bound(2, 1, 0, Infinity, 2), bound(0, 3, 1.1, 2, 1)],
    ));
    near(seconds, [0, 4.5, 1.5, 1.1]);
    near(missed.map(({ by }) => by), [0.5, 1, 0.1]);
    near(acceptStaged(solve(free(1, 4.5), [bound(0, 2, 0, 1.2, 1), bound(2, 1, 0, Infinity, 2)])).seconds, [0, 4.5, 1.2]);
  });

  test("a moment that is counted back stands close before the later one, and one after the begin stands early", (): void => {
    near(acceptStaged(solve([...free(1), moment(5)], [bound(3, 2, -Infinity, -1)])).seconds, [0, 0, 4, 5]);
    near(acceptStaged(solve([...free(1), moment(10)], [bound(0, 2, 2, Infinity), bound(2, 3, 1, Infinity)])).seconds, [0, 0, 2, 10]);
  });

  test("a movement keeps its wish and the wait before it takes the rest", (): void => {
    near(acceptStaged(solve(free(1, 3), [bound(0, 2, 0.2, Infinity), limited(2, 1, 0.4, 1)])).seconds, [0, 3, 2]);
  });

  test("a movement that nobody gave a duration is named as hurried", (): void => {
    const lone = acceptStaged(solve(free(1), [bound(0, 2, 0.2, Infinity), limited(2, 1, 0.32)]));
    near(lone.seconds, [0, 0.52, 0.2]);
    assert.deepEqual([...lone.hurried], [1]);
    assert.deepEqual([...acceptStaged(solve(free(0), [limited(0, 1, 0.32, 0.8)])).hurried], []);
    assert.deepEqual([...acceptStaged(solve(free(0), [limited(0, 1, 0.32), bound(0, 1, 0, Infinity, 0.8)])).hurried], []);
    // A level throw over 4.905 m at 45 degrees lasts sqrt(2 * 4.905 / 9.81) s, and its row states that alone.
    const throwing = acceptStaged(solve(free(0), [{ ...limited(0, 1, Math.sqrt((2 * 4.905) / 9.81)), most: Math.sqrt((2 * 4.905) / 9.81) }]));
    near(throwing.seconds, [0, 1]);
    assert.deepEqual([...throwing.hurried], []);
  });

  test("a contradiction tells what is missing and what would solve it", (): void => {
    const [error] = refuseStaged(solve(free(1), [bound(0, 2, 2, Infinity), bound(2, 1, 3, Infinity), bound(0, 1, 0, 4.2)]));
    assert.ok(Math.abs(Number(error.value) - 0.8) < 1e-3);
    assert.ok(error.reason.includes("0.8 s"));
    near(missStaged(solve(free(1), [bound(0, 2, 2, Infinity), bound(2, 1, 3, Infinity), bound(0, 1, 0, 4.2)])).value.seconds, [0, 5, 2]);
    // Any one member that gives way by the missing seconds solves it.
    assert.ok(["from 2 s to 1.2 s", "from 3 s to 2.2 s", "from 4.2 s to 5 s"].some((change) => error.fix.includes(change)));
    const [early] = refuseStaged(solve([...free(1), moment(0.5)], [bound(3, 2, -Infinity, -1)]));
    assert.ok(early.reason.includes("moment 2 lies in the staging") && early.reason.includes("0.5 s"));
  });

  test("a still pose has two ends at one second", (): void => {
    near(acceptStaged(solve(free(2), [bound(0, 1, 0, 0), bound(0, 2, 0, Infinity), bound(2, 3, 0, Infinity), bound(3, 1, 0, Infinity)])).seconds, [0, 0, 0, 0]);
  });

  test("starts and lengths in tenths are never refused for their rounding", (): void => {
    for (let start = 1; start < 200; ++start)
      for (let length = 1; length < 100; length += 7)
        acceptStaged(solve(free(1, (start + length) / 10), [bound(0, 2, start / 10, start / 10), bound(2, 1, length / 10, length / 10)]));
  });

  test("a moment beside an event that never comes keeps its second", (): void => {
    const { seconds } = acceptStaged(solve(
      free(4, 5), [bound(0, 2, 1, 1), bound(2, 3, 0, Infinity), bound(3, 4, 1, 1), bound(4, 5, 1, 1, 9)], [{ moment: 3, second: null }],
    ));
    near(seconds, [0, 5, 1]);
    gone(seconds, [3, 4, 5]);
  });

  describe("wanted seconds that follow a curve", (): void => {
    const curve = (...keys: readonly (readonly [moment: number, value: number])[]): IAutoMovieResolvedDuration.ICurve => ({
      type: "curve", keys: keys.map(([at, value]) => ({ moment: at, value, rate: null })),
    });
    /** Passes that follow each other from the begin on, all with one curve. */
    const passes = (count: number, prefers: IAutoMovieResolvedDuration.ICurve): IAutoMovieResolvedDuration[] =>
      Array.from({ length: count }, (_, pass) => ({ ...bound(pass === 0 ? 0 : pass + 1, pass + 2, 0.01, Infinity), prefers }));
    const lengths = (seconds: Float64Array, count: number): readonly number[] =>
      Array.from({ length: count }, (_, pass) => seconds[pass + 2]! - (pass === 0 ? 0 : seconds[pass + 1]!));

    test("one key is a number, and none that comes is no wish", (): void => {
      near(acceptStaged(solve(free(3), passes(3, curve([0, 0.7])))).seconds, [0, 0, 0.7, 1.4, 2.1]);
      const { seconds, missed } = acceptStaged(solve([...free(3), moment()], passes(3, curve([5, 0.7])), [{ moment: 5, second: null }]));
      near(seconds, [0, 0, 0.01, 0.02, 0.03]);
      assert.equal(missed.length, 0);
    });

    test("each pass is as long as the curve says at its begin", (): void => {
      // Two keys without a rate rest at both ends: v(t) = 1.2 - 0.6 (3 s^2 - 2 s^3) with s = t / 60.
      const { seconds, missed } = acceptStaged(solve([...free(40), moment(60)], passes(40, curve([0, 1.2], [42, 0.6]))));
      assert.equal(missed.length, 0);
      lengths(seconds, 40).forEach((length, pass) => {
        const s: number = (pass === 0 ? 0 : seconds[pass + 1]!) / 60;
        assert.ok(Math.abs(length - (1.2 - 0.6 * s * s * (3 - 2 * s))) < 1e-3);
      });
    });

    test("three passes under a period that falls by a tenth of a second in each second", (): void => {
      const falling: IAutoMovieResolvedDuration.ICurve = {
        type: "curve", keys: [{ moment: 0, value: 1, rate: -0.1 }, { moment: 5, value: 0.5, rate: -0.1 }],
      };
      near(acceptStaged(solve([...free(3), moment(5)], passes(3, falling))).seconds, [0, 0, 1, 1.9, 2.71]);
    });

    test("a curve that throws its own key to and fro is played, and what it misses is told", (): void => {
      // The pass ends at T = 1 + v(1) with v(1) = 0.1 + 99.9 (3 s^2 - 2 s^3) and s = 1 / T.
      const result = solve(free(2), [bound(0, 2, 1, 1), { ...bound(2, 3, 0.01, Infinity), prefers: curve([0, 0.1], [3, 100]) }]);
      const { seconds } = result.value;
      const s: number = 1 / seconds[3]!;
      assert.ok(seconds[2] === 1 && seconds[3]! >= 1.01);
      if (Math.abs(seconds[3]! - 1.1 - 99.9 * s * s * (3 - 2 * s)) > 1e-2)
        assert.deepEqual(refuseStaged(result).map(({ kind }) => kind), ["undecided"]);
    });

    test("a curve whose value jumps over every answer is named with its miss", (): void => {
      // Moment 5 lies 3 s before the end of the pass. Before 0.5 s it leaves 2 s to the pass, after it 1 s.
      const rows = [bound(0, 2, 2, 2), { ...bound(2, 3, 0.01, Infinity), prefers: curve([4, 2], [5, 1]) }, bound(5, 3, 3, 3)];
      const { value: { seconds }, errors: [error] } = missStaged(solve([...free(2), moment(0.5), moment()], rows));
      // The nearest try is played, and its bounds hold.
      assert.ok(Math.abs(seconds[2]! - 2) < 1e-3 && seconds[3]! - seconds[2]! >= 0.01 && Math.abs(seconds[3]! - seconds[5]! - 3) < 1e-3);
      assert.equal(error.kind, "undecided");
      assert.ok(error.reason.includes("\"2-3\"") && error.reason.includes("moment 5 moves"));
      assert.match(error.reason, /read with it at [\d.]+ s, the curve puts it at [\d.]+ s/);
      assert.ok(Math.abs(Number(error.value)) > 0.1);
    });

    test("passes that are pressed give way in proportion to the curve", (): void => {
      const count: number = 100;
      const wide: Float64Array = acceptStaged(solve(free(count), passes(count, curve([0, 1.2], [count + 1, 0.6])))).seconds;
      const end: number = 0.8 * wide[count + 1]!;
      const { seconds } = acceptStaged(solve(
        free(count, end), [...passes(count, curve([0, 1.2], [count + 1, 0.6])), bound(count + 1, 1, 0, 0)],
      ));
      const shares: readonly number[] = lengths(seconds, count).map((length, pass) => {
        const s: number = (pass === 0 ? 0 : seconds[pass + 1]!) / end;
        return length / (1.2 - 0.6 * s * s * (3 - 2 * s));
      });
      assert.ok(Math.max(...shares) - Math.min(...shares) < 1e-3);
    });

    test("the order of the durations changes no second beyond the tolerance", (): void => {
      const rows = passes(30, curve([0, 0.6], [31, 1.2]));
      const [first, turned] = [rows, [...rows].reverse()].map((durations) => acceptStaged(solve(free(30), durations)).seconds);
      first!.forEach((second, index) => assert.ok(Math.abs(second - turned![index]!) < 1e-3));
    });

    test("a key at an event changes no pass that began before it", (): void => {
      const rows = passes(6, curve([0, 1], [8, 0.4]));
      const moments = [...free(6), moment()];
      const open: Float64Array = acceptStaged(solve(moments, rows, [{ moment: 8, second: null }])).seconds;
      near(open, [0, 0, 1, 2, 3, 4, 5, 6]);
      const { seconds, missed } = acceptStaged(solve(moments, rows, [{ moment: 8, second: 2.5 }]));
      near(seconds, [0, 2.5, 1, 2, 3, 3.4, 3.8, 4.2]);
      assert.equal(missed.length, 0);
    });
  });

  /** A bound that the staging itself needs. */
  const staged = (from: number, to: number, least = 0): IAutoMovieResolvedDuration => ({ ...bound(from, to, least, Infinity), statement: null });
  const plan = (
    moments: readonly IAutoMovieResolvedMoment[],
    durations: readonly IAutoMovieResolvedDuration[],
    cuts: readonly AutoMovieKinematicsMomentTimes.ICut[],
    events: readonly AutoMovieKinematicsMomentTimes.IEvent[] = [],
  ): IAutoMovieStagingResult<AutoMovieKinematicsMomentTimes.ITimes, AutoMovieKinematicsMomentTimes.ITimes> =>
    AutoMovieKinematicsMomentTimes.solve({ moments, durations, tolerance: 1e-3, events, wanted: [], cuts });

  /** Three parts of one group, 0 to 0.3, 0.35 to 0.7 and 0.7 to 0.9 s, and moment 2 beside them. */
  const parts = [
    bound(0, 3, 0, 0), bound(3, 4, 0.3, 0.3), bound(4, 5, 0.05, 0.05), bound(5, 6, 0.35, 0.35), bound(6, 7, 0, 0), bound(7, 8, 0.2, 0.2),
    ...[2, 3, 4, 5, 6, 7, 8].map((at) => staged(at, 1)),
  ];
  const calls = (at: number): readonly AutoMovieKinematicsMomentTimes.ICut[] => [[3, 4], [5, 6], [7, 8]].map(([from, to]) => ({ moment: at, from, to }));
  const called = (end: number | null, second: number | null): readonly IAutoMovieResolvedMoment[] =>
    [moment(0), moment(end), moment(second), ...Array.from({ length: 6 }, () => moment())];

  test("replaying two past calls cannot replace the first end with the second", () => {
    const moments = [moment(0), moment(5), moment(1), moment(2), moment(), moment()];
    const durations = [bound(0, 4, 0, 0), bound(4, 5, 4, 4)];
    const cuts = [3, 2].map((at) => ({ moment: at, from: 4, to: 5 }));
    const original = acceptStaged(plan(moments, durations, []));
    const first = acceptStaged(plan(moments, durations, cuts));
    assert.equal(original.seconds[5], 4);
    assert.equal(first.seconds[5], 1);
    for (const seconds of [original.seconds, first.seconds]) {
      const replay = acceptStaged(AutoMovieKinematicsMomentTimes.solve({
        moments, durations, tolerance: 1e-3, events: [], wanted: [], cuts, past: { second: 3, seconds, curved: [] },
      }));
      assert.deepEqual(replay.seconds, first.seconds);
    }
  });

  test("a group that is called off ends what is in force and begins nothing after it", (): void => {
    for (const end of [2, 0.5, null]) {
      const { seconds } = acceptStaged(plan(called(end, 0.24), parts, calls(2)));
      near(seconds, [0, end ?? 0.24, 0.24, 0, 0.24]);
      gone(seconds, [5, 6, 7, 8]);
    }
    // The same plan without the call does not fit, so its last parts go on after the end.
    const whole = missStaged(plan(called(0.5, 0.24), parts, []));
    assert.ok(whole.errors.length > 0 && whole.errors.every(({ kind }) => kind === "conflict"));
    near(whole.value.seconds, [0, 0.5, 0.24, 0, 0.3, 0.35, 0.7, 0.7, 0.9]);
    const later = acceptStaged(plan(called(2, 0.5), parts, calls(2))).seconds;
    near(later, [0, 2, 0.5, 0, 0.3, 0.35, 0.5]);
    gone(later, [7, 8]);
  });

  test("the plan before a call knows nothing of it", (): void => {
    const whole = [0, 2, 0.5, 0, 0.3, 0.35, 0.7, 0.7, 0.9];
    const { seconds, before } = acceptStaged(plan(called(2, 0.5), parts, calls(2)));
    assert.equal(before?.moment, 2);
    near(before!.seconds, whole);
    for (const at of [0, 1, 2, 3, 4, 5]) assert.equal(before!.seconds[at], seconds[at], `${at}`);
    // Between two parts nothing is in force, and what comes later does not begin in any plan.
    assert.equal(acceptStaged(plan(called(2, 0.32), parts, calls(2))).before, null);
    // Of two calls the first one counts. Once it has passed, the second one finds nothing in force.
    const moments = [...called(2, 0.24), moment(0.5)];
    const both = [...calls(9), ...calls(2)];
    const first = acceptStaged(plan(moments, parts, both));
    assert.equal(first.before?.moment, 2);
    assert.equal(acceptStaged(AutoMovieKinematicsMomentTimes.solve({
      moments, durations: parts, tolerance: 1e-3, events: [], wanted: [], cuts: both, past: { second: 0.24, seconds: first.seconds, curved: [] },
    })).before, null);
  });

  test("an approach that began before a cut yields a before-plan while cancelling arrival after the cut", (): void => {
    const moments = [moment(0), moment(2), moment(0.5), moment(), moment(), moment()];
    const durations = [
      bound(0, 3, 0, 0),
      bound(3, 4, 1, 1),
      bound(4, 5, 0.2, 0.2),
      staged(3, 1),
      staged(4, 1),
      staged(5, 1),
    ];
    const { seconds, before } = acceptStaged(
      plan(moments, durations, [{ moment: 2, from: 4, to: 5, begins: 3 }]),
    );
    assert.equal(before?.moment, 2);
    near(before!.seconds, [0, 2, 0.5, 0, 1, 1.2]);
    near(seconds.slice(0, 4), [0, 2, 0.5, 0]);
    gone(seconds, [4, 5]);
  });

  test("a moment that calls off and never comes changes nothing", (): void => {
    const { seconds } = acceptStaged(plan(called(2, null), parts, calls(2), [{ moment: 2, second: null }]));
    near([...seconds].filter((_, at) => at !== 2), [0, 2, 0, 0.3, 0.35, 0.7, 0.7, 0.9]);
    gone(seconds, [2]);
    assert.equal(refuseStaged(plan(called(0.5, null), parts, calls(2), [{ moment: 2, second: null }]))[0]?.kind, "conflict");
  });

  test("two calls count in the order of their seconds and not of their list", (): void => {
    const moments = [...called(2, 0.24), moment(0.5)];
    const both = [...calls(2), ...calls(9)];
    const first = acceptStaged(plan(moments, parts, both)).seconds;
    near(first, [0, 2, 0.24, 0, 0.24]);
    assert.deepEqual(come(acceptStaged(plan(moments, parts, [...both].reverse())).seconds), come(first));
  });

  test("a call at the end of a called part counts at its planned second", (): void => {
    const { seconds } = acceptStaged(plan(called(2, null), [bound(4, 2, 0, 0), ...parts], calls(2)));
    near(seconds, [0, 2, 0.3, 0, 0.3]);
    gone(seconds, [5, 6, 7, 8]);
  });

  describe("instants that a called statement names", (): void => {
    const LASTS = [0.2, 0.3, 0.25, 0.36, 0.3, 0.5];
    const FIRST = 3;
    const OWN = FIRST + LASTS.length;
    const own = (at: number): IAutoMovieResolvedMoment["statement"] => ({ path: [`part${at}`], passes: [] });
    const instant = (at: number): IAutoMovieResolvedMoment["statement"] => ({ path: [`instant${at}`], passes: [] });
    /** Six beats of 1.91 s. Each part lasts from one instant to the next and owns its two edges. */
    const beats = (props: {
      readonly end: number;
      readonly cut: IAutoMovieResolvedMoment;
      readonly more?: readonly IAutoMovieResolvedDuration[];
      readonly others?: readonly AutoMovieKinematicsMomentTimes.IReader[];
      readonly events?: readonly AutoMovieKinematicsMomentTimes.IEvent[];
    }): AutoMovieKinematicsMomentTimes.ITimes => {
      const { end, cut, more = [], others = [], events = [] } = props;
      const before = (index: number): number => index === 0 ? 0 : FIRST + index - 1;
      const edges = (index: number): readonly [number, number] => [OWN + 2 * index, OWN + 2 * index + 1];
      return acceptStaged(AutoMovieKinematicsMomentTimes.solve({
        moments: [
          moment(0), moment(end), cut,
          ...LASTS.map((_, index) => ({ ...moment(), statement: instant(index) })),
          ...LASTS.flatMap((_, index) => [{ ...moment(), statement: own(index) }, { ...moment(), statement: own(index) }]),
        ],
        durations: [
          ...LASTS.map((lasts, index) => ({ ...bound(before(index), FIRST + index, 0, Infinity, lasts), statement: instant(index) })),
          ...LASTS.flatMap((_, index) => [
            { ...bound(before(index), edges(index)[0], 0, 0), statement: own(index) },
            { ...bound(FIRST + index, edges(index)[1], 0, 0), statement: own(index) },
          ]),
          ...more,
          ...Array.from({ length: OWN - 2 + 2 * LASTS.length }, (_, index) => staged(index + 2, 1)),
        ],
        tolerance: 1e-3, events, wanted: [],
        cuts: LASTS.map((_, index) => ({ moment: 2, from: edges(index)[0], to: edges(index)[1] })),
        readers: [
          ...LASTS.map((_, index) => ({ moments: [before(index), FIRST + index, ...edges(index)], cuts: [2] })),
          ...others,
        ],
      }));
    };
    const instants = (seconds: Float64Array): Float64Array => seconds.slice(FIRST, OWN);
    const NATURAL = [0.2, 0.5, 0.75, 1.11, 1.41, 1.91];
    const PRESSED = NATURAL.map((second) => (second * 1.4) / 1.91);

    test("an early end of the staging hurries none that only called parts name", (): void => {
      const { seconds, before } = beats({ end: 1.4, cut: moment(0.6) });
      near(instants(before!.seconds), NATURAL);
      // The third part is under way at the call, and what would end after the staging does not come.
      near(instants(seconds), NATURAL.slice(0, 4));
      near(seconds.slice(OWN, OWN + 6), [0, 0.2, 0.2, 0.5, 0.5, 0.6]);
      gone(seconds, [FIRST + 4, FIRST + 5, ...Array.from({ length: 6 }, (_, at) => OWN + 6 + at)]);
    });

    test("one that a remaining statement names still comes within the staging", (): void => {
      near(instants(beats({ end: 1.4, cut: moment(0.6), others: [{ moments: [OWN - 1], cuts: [] }] }).seconds), PRESSED);
    });

    test("a call that never comes frees none", (): void => {
      const open = [{ moment: 2, second: null }];
      near(instants(beats({ end: 1.4, cut: moment(), events: open }).seconds), PRESSED);
    });

    test("a call that is itself such an instant comes within the staging", (): void => {
      const { seconds } = beats({ end: 0.5, cut: moment(), more: [bound(OWN - 4, 2, 0, 0)] });
      near([seconds[2], ...instants(seconds).slice(0, 3)], [0.5, ...NATURAL.slice(0, 3).map((second) => (second * 0.5) / 0.75)]);
    });
  });

  test("another statement keeps the instant that it shares with one that is called off", (): void => {
    // Moment 2 calls off, moment 3 is the shared instant, 4 and 5 the own moments of the called one.
    const { seconds } = acceptStaged(plan(
      [moment(0), moment(3), moment(1), moment(), moment(), moment(), moment()],
      [bound(2, 3, 0, 0), bound(3, 4, 0, 0), bound(4, 5, 1, 1), bound(3, 6, 0.5, 0.5)], [{ moment: 2, from: 4, to: 5 }],
    ));
    near(seconds, [0, 3, 1, 1]);
    near([seconds[6]], [1.5]);
    gone(seconds, [4, 5]);
  });

  test("what waits for an end that is called off follows the actual one, and what was due before it comes at once", (): void => {
    const rows = [bound(0, 3, 0, 0), bound(3, 4, 1, 1), bound(4, 5, 0.2, 0.2), bound(4, 6, -Infinity, -0.1)];
    const { seconds, missed } = acceptStaged(plan([moment(0), moment(4), moment(0.4), moment(), moment(), moment(), moment()], rows, [{ moment: 2, from: 3, to: 4 }]));
    near(seconds, [0, 4, 0.4, 0, 0.4, 0.6, 0.4]);
    // The second should have been 0.1 s before the end and comes with it.
    assert.deepEqual(missed.map(({ duration }) => duration), [3]);
    assert.ok(Math.abs(missed[0].by - 0.1) < 1e-3);
  });

  test("an interval without an end lasts until it is called off", (): void => {
    const moments = [moment(0), moment(5), moment(2), moment(), moment(), moment()];
    const rows = [bound(0, 3, 1, 1), staged(3, 4), bound(5, 4, 0, 0)];
    const waiting = [{ moment: 5, second: null }];
    gone(acceptStaged(plan(moments, rows, [], waiting)).seconds, [4, 5]);
    near(acceptStaged(plan(moments, rows, [{ moment: 2, from: 3, to: 4 }], waiting)).seconds, [0, 5, 2, 1, 2]);
  });

  test("an event leaves every second before it as it was, to the last bit", (): void => {
    // A rhythm of 0.1, 0.2 and 0.4 s pressed into 0.6 s. A follow-up of 2 s begins at the event.
    const rhythm = [bound(0, 2, 0, Infinity, 0.1), bound(2, 3, 0, Infinity, 0.2), bound(3, 1, 0, Infinity, 0.4), bound(4, 5, 2, 2)];
    const moments = (end: number): IAutoMovieResolvedMoment[] => [moment(0), moment(end), moment(), moment(), moment(), moment()];
    const open = acceptStaged(plan(moments(0.6), rhythm, [], [{ moment: 4, second: null }])).seconds;
    gone(open, [4, 5]);
    const { value: { seconds: late }, errors: short } = missStaged(plan(moments(0.6), [...rhythm, staged(5, 1)], [], [{ moment: 4, second: 0.24 }]));
    assert.equal(short[0].kind, "conflict");
    assert.ok(short[0].reason.includes("has come at 0.24 s"));
    near(late, [0, 0.6, open[2], open[3], 0.24, 2.24]);
    const come = acceptStaged(plan(moments(0.6), rhythm, [], [{ moment: 4, second: 0.24 }])).seconds;
    assert.equal(come[2], open[2]);
    assert.ok(open[2] < 0.24 && open[3] > 0.24);
    assert.equal(come[4], 0.24);
    near(come, [0, 0.6, open[2], open[3], 0.24, 2.24]);
  });

  test("what has passed stands to the last bit, and the rest is planned as if it were one call", (): void => {
    const rhythm = [bound(0, 2, 0, Infinity, 0.1), bound(2, 3, 0, Infinity, 0.2), bound(3, 1, 0, Infinity, 0.4), bound(4, 5, 2, 2)];
    const moments = [moment(0), moment(0.6), moment(), moment(), moment(), moment()];
    const open = acceptStaged(plan(moments, rhythm, [], [{ moment: 4, second: null }])).seconds;
    const whole = acceptStaged(plan(moments, rhythm, [], [{ moment: 4, second: 0.24 }]));
    const past = { second: 0.24, seconds: Float64Array.from(open, (second, index) => (index === 4 ? 0.24 : second)), curved: [] };
    // The last bound asks for more than there was. It moves nothing and is named.
    const rows = [...rhythm, limited(0, 2, 0.5)];
    const { seconds, missed, unmet } = acceptStaged(AutoMovieKinematicsMomentTimes.solve({
      moments, durations: rows, tolerance: 1e-3, events: [{ moment: 4, second: 0.24 }], wanted: [], cuts: [], past,
    }));
    assert.equal(seconds[2], open[2]);
    assert.equal(seconds[4], 0.24);
    near(seconds, [...whole.seconds]);
    assert.deepEqual(missed.map(({ duration }) => duration), whole.missed.map(({ duration }) => duration));
    assert.deepEqual([...unmet], [4]);
  });

  test("a call that has passed stays one, whether the plan before it or the one after it is handed over", (): void => {
    const moments = called(2, 0.24);
    const { seconds: whole, before } = acceptStaged(plan(moments, parts, calls(2)));
    // Before the call the part in force would end at 0.3 s, and after it that part has ended with the call.
    for (const [second, passed] of [[0.24, before!.seconds], [0.24, whole], [1, whole]] as const) {
      const { seconds, unmet } = acceptStaged(AutoMovieKinematicsMomentTimes.solve({
        moments, durations: parts, tolerance: 1e-3, events: [], wanted: [], cuts: calls(2), past: { second, seconds: passed, curved: [] },
      }));
      assert.deepEqual(come(seconds), come(whole));
      // What was called off asks nothing any more.
      assert.deepEqual([...unmet], []);
    }
  });

  test("a pass that has begun keeps what its curve wanted then", (): void => {
    const prefers: IAutoMovieResolvedDuration["prefers"] = { type: "curve", keys: [{ moment: 0, value: 1, rate: null }, { moment: 4, value: 0.4, rate: null }] };
    const rows = [[0, 2], [2, 3]].map(([from, to]): IAutoMovieResolvedDuration => ({ ...bound(from!, to!, 0.01, Infinity), prefers }));
    const moments = [...free(2, 3), moment()];
    const open = acceptStaged(solve(moments, rows, [{ moment: 4, second: null }]));
    near(open.seconds, [0, 3, 1, 2]);
    assert.deepEqual(open.curved.map(({ duration }) => duration), [0, 1]);
    // The event comes within the second pass. That one ends as it was begun.
    const seconds = open.seconds.map((second, at) => (at === 4 ? 1.5 : second));
    const later = acceptStaged(AutoMovieKinematicsMomentTimes.solve({
      moments, durations: rows, tolerance: 1e-3, events: [{ moment: 4, second: 1.5 }], wanted: [], cuts: [], past: { second: 1.5, seconds, curved: open.curved },
    }));
    near([...later.seconds].slice(2), [1, 2, 1.5]);
  });

  test("events are taken in the order of their seconds, and each lets the end of the staging follow", (): void => {
    const rows = [bound(0, 2, 0.5, 0.5), bound(2, 3, 0, Infinity), bound(3, 4, 1, 1), bound(4, 5, 0, Infinity), bound(5, 6, 0.5, 0.5), ...[2, 3, 4, 5, 6].map((at) => staged(at, 1))];
    const events = [{ moment: 5, second: 2.25 }, { moment: 3, second: 0.75 }];
    const { seconds } = acceptStaged(plan(free(5), rows, [], events));
    near(seconds, [0, 2.75, 0.5, 0.75, 1.75, 2.25, 2.75]);
    assert.deepEqual([...acceptStaged(plan(free(5), rows, [], [...events].reverse())).seconds], [...seconds]);
  });

  test("an answer that would need time before its event begins at the event", (): void => {
    // The answer lands 0.1 s after the event and would have to begin 0.4 s before that.
    const { seconds } = acceptStaged(plan(free(3, 3), [bound(2, 3, 0.1, 0.1), bound(3, 4, -0.4, -0.4)], [], [{ moment: 2, second: 1 }]));
    near(seconds, [0, 3, 1, 1.1, 1]);
  });

  test("a call at the very second of an event counts after it", (): void => {
    const moments = [...called(2, null), moment(), moment()];
    const rows = [...parts, bound(2, 9, 0, 0), bound(9, 10, 0.6, 0.6)];
    const { seconds } = acceptStaged(plan(moments, rows, calls(2), [{ moment: 2, second: 0.24 }]));
    near(seconds, [0, 2, 0.24, 0, 0.24]);
    gone(seconds, [5, 6, 7, 8]);
    assert.equal(seconds[9], 0.24);
    near([seconds[10]], [0.84]);
  });

  /** A moment at a share between two others. */
  const share = (from: number, to: number, at: number): IAutoMovieResolvedMoment => ({ ...moment(), between: { from, to, share: at } });

  test("a pass is as long as the time between its shares needs", (): void => {
    const moments = [moment(0), moment(), moment(), share(0, 2, 0.1), share(0, 2, 0.6)];
    // Nothing ties the end of the staging to the pass here, so it stays at its begin.
    near(acceptStaged(solve(moments, [bound(0, 2, 0.001, Infinity, 1), bound(3, 4, 0.2, Infinity)])).seconds, [0, 0, 1, 0.1, 0.6]);
    near(acceptStaged(solve(moments, [bound(0, 2, 0.001, Infinity, 1), bound(3, 4, 0.6, Infinity)])).seconds, [0, 0, 1.2, 0.12, 0.72]);
    near(acceptStaged(solve(moments, [bound(0, 2, 0.001, Infinity, 1), bound(3, 4, 0.1, 0.3)])).seconds, [0, 0, 0.6, 0.06, 0.36]);
    // The same need over an open moment between the two shares.
    near(acceptStaged(solve([...moments, moment()], [bound(0, 2, 0.001, Infinity, 1), bound(3, 5, 0.4, Infinity), bound(5, 4, 0.2, Infinity)])).seconds, [0, 0, 1.2, 0.12, 0.72, 0.52]);
    // At most 1.1 s are stated for the pass. It lasts the 1.2 s that its shares need.
    const { value: { seconds }, errors: [error] } = missStaged(solve(moments, [bound(0, 2, 0.001, 1.1), bound(3, 4, 0.6, Infinity)]));
    near(seconds, [0, 0, 1.2, 0.12, 0.72]);
    assert.equal(error.kind, "conflict");
    assert.ok(error.reason.includes("3-4") && error.reason.includes("0-2"));
  });

  test("a need across two passes lengthens both in proportion, and an unproved one is undecided", (): void => {
    // From the middle of a pass of 1 s to the middle of one of 2 s are 1.5 s. 3 s need twice both.
    const passes = (later: number): readonly IAutoMovieResolvedMoment[] => [moment(0), moment(), moment(), moment(), share(0, 2, 0.5), share(2, 3, later)];
    const need = bound(4, 5, 3, Infinity);
    const loose = [bound(0, 2, 0, Infinity, 1), bound(2, 3, 0, Infinity, 2), need];
    const tight = [bound(0, 2, 0, 1, 1), bound(2, 3, 0, Infinity, 2), need];
    near(acceptStaged(solve(passes(0.5), loose)).seconds, [0, 0, 2, 6, 1, 4]);
    // The first pass may not grow. Half of both together is still one time, so the second bears it all.
    near(acceptStaged(solve(passes(0.5), tight)).seconds, [0, 0, 1, 6, 0.5, 3.5]);
    // From the middle to a quarter are half of the first and a quarter of the second, 1 s.
    near(acceptStaged(solve(passes(0.25), loose)).seconds, [0, 0, 3, 9, 1.5, 4.5]);
    const split = missStaged(solve(passes(0.25), tight));
    assert.equal(split.errors[0]?.kind, "undecided");
    near(split.value.seconds, [0, 0, 3, 9, 1.5, 4.5]);
  });

  test("shares of shares and a pass without an end follow the moments around them", (): void => {
    const nested = [moment(0), moment(8), moment(), share(0, 2, 0.5), share(3, 2, 0.5)];
    near(acceptStaged(solve(nested, [bound(0, 2, 4, 4)])).seconds, [0, 8, 4, 2, 3]);
    gone(acceptStaged(solve(nested, [], [{ moment: 2, second: null }])).seconds, [2, 3, 4]);
  });

  test("an around-moment bound behind a share advances past the share without collapsing its pass", (): void => {
    // Moment 4 is a 0.75 share of pass [2, 3] = [4, 6] (5.5 s); moment 5 is tied to moment 4
    // and also anchors share moment 6 so it sits in `around` at 0 s in round 0.
    const moments = [
      moment(0),
      moment(9),
      moment(),
      moment(),
      share(2, 3, 0.75),
      moment(),
      share(0, 5, 0.5),
    ];
    const rows = [
      bound(0, 2, 4, 4),
      bound(2, 3, 2, 2),
      bound(4, 5, 0, 0),
      bound(5, 1, 0, Infinity),
    ];
    near(acceptStaged(solve(moments, rows)).seconds, [0, 9, 4, 6, 5.5, 5.5, 2.75]);
  });

  /** A moment that a manner moves. */
  const moved = (shift: number, second: number | null = null): IAutoMovieResolvedMoment => ({ ...moment(second), shift });

  test("a shifted moment moves alone, as far as the bounds let it", (): void => {
    const steps = (least: number): IAutoMovieResolvedDuration[] => [bound(0, 2, 0, Infinity, 1), bound(2, 3, least, Infinity, 1), bound(3, 4, 0, Infinity, 1)];
    const seconds = (least: number, ...moments: readonly IAutoMovieResolvedMoment[]): ArrayLike<number> =>
      acceptStaged(solve([...free(0), ...moments], [...steps(least), bound(4, 1, 0, 0)])).seconds;
    near(seconds(0, moved(0.1), moment(), moment()), [0, 3, 1.1, 2, 3]);
    near(seconds(1, moved(0.1), moment(), moment()), [0, 3, 1.1, 2.1, 3]);
    near(seconds(1, moved(-0.1), moment(), moment()), [0, 3, 0.9, 2, 3]);
    // Two shifts do not add up, and a stated second stands.
    near(seconds(0, moved(0.1), moved(0.2), moment()), [0, 3, 1.1, 2.2, 3]);
    near(seconds(0, moment(), moment(), moved(0.2, 3)), [0, 3, 1, 2, 3]);
    // At most 0.05 s of room before the stated second.
    near(acceptStaged(solve([...free(0), moment(), moved(0.2), moment(3)], [...steps(0), bound(3, 4, 0.95, Infinity)])).seconds, [0, 0, 1, 2.05, 3]);
  });

  test("a moment at a share goes with the two that are shifted", (): void => {
    const moments = [moment(0), moment(4), moment(), moved(0.2), share(2, 3, 0.5)];
    near(acceptStaged(solve(moments, [bound(0, 2, 1, 1), bound(2, 3, 0, Infinity, 2)])).seconds, [0, 4, 1, 3.2, 2.1]);
  });

  test("every time a thousand times longer gives every second a thousand times later", (): void => {
    const large = (row: IAutoMovieResolvedDuration): IAutoMovieResolvedDuration => ({ ...row, least: row.least * 1000, most: row.most * 1000 });
    const { seconds } = acceptStaged(AutoMovieKinematicsMomentTimes.solve({
      moments: called(500, 240), durations: parts.map(large), tolerance: 1, events: [], wanted: [], cuts: calls(2),
    }));
    [0, 500, 240, 0, 240].forEach((second, at) => assert.ok(Math.abs(seconds[at] - second) < 1e-3, `${at}`));
    gone(seconds, [5, 6, 7, 8]);
  });

  test("a tolerance below the rounding of the seconds is named, and the seconds are given", (): void => {
    const { value: { seconds }, errors } = missStaged(AutoMovieKinematicsMomentTimes.solve({
      moments: free(1), durations: [bound(0, 2, 1e6, Infinity)], tolerance: 1e-9, events: [], wanted: [], cuts: [],
    }));
    assert.deepEqual(errors.map(({ kind }) => kind), ["range"]);
    near(seconds, [0, 0, 1e6]);
  });

  test("three machines of one table of rows", (): void => {
    // A reach, a grip 0.2 s later, and the thing down again at 3 s after a movement of 1 s.
    near(acceptStaged(solve(
      [...free(3), moment(3)],
      [limited(0, 2, 0.32, 0.8), bound(2, 3, 0.2, 0.2), bound(3, 4, 0, Infinity), limited(4, 5, 0.4, 1)],
    )).seconds, [0, 0, 0.8, 1, 2, 3]);
    // Four feet of one walk: ten periods of 1.1 s that have 9.9 s.
    const passes = Array.from({ length: 11 }, (_, pass) => pass + 2);
    const walk = acceptStaged(solve(
      [moment(0), moment(9.9), ...passes.map(() => moment())],
      [bound(0, 2, 0, 0), bound(12, 1, 0, 0), ...passes.slice(1).map((at) => bound(at - 1, at, 0.5, Infinity, 1.1))],
    ));
    near(walk.seconds, [0, 9.9, ...passes.map((_, pass) => 0.99 * pass)]);
    walk.missed.forEach(({ by }) => assert.ok(Math.abs(by + 0.11) < 1e-3));
    // Three joints of an arm that arrive together, then a turn that takes longer.
    near(acceptStaged(solve(
      free(3), [limited(0, 2, 2.1), limited(0, 2, 1.6), limited(0, 2, 0.9), bound(2, 3, 0.5, 0.5), limited(3, 4, 3)],
    )).seconds, [0, 0, 2.1, 2.6, 5.6]);
    // Three joints that arrive together at 1 s, one of which starts 0.7 s after the others.
    near(acceptStaged(solve(
      free(4, 1), [bound(0, 2, 0, 0), bound(0, 3, 0, 0), bound(0, 4, 0.7, 0.7), bound(2, 1, 0, Infinity), bound(3, 1, 0, Infinity), bound(4, 1, 0, Infinity)],
    )).seconds, [0, 1, 0, 0, 0.7]);
  });

  /** Longest ways between all moments by Floyd and Warshall, or `null` for a contradiction. */
  const reach = (count: number, edges: readonly (readonly [number, number, number])[]): number[][] | null => {
    const way = Array.from({ length: count }, (_, i) => Array.from({ length: count }, (__, j) => (i === j ? 0 : -Infinity)));
    for (const [from, to, least] of edges) way[from][to] = Math.max(way[from][to], least);
    for (let k = 0; k < count; ++k)
      for (let i = 0; i < count; ++i)
        for (let j = 0; j < count; ++j) way[i][j] = Math.max(way[i][j], way[i][k] + way[k][j]);
    return way.some((row, i) => row[i] > 1e-10) ? null : way;
  };
  /** The published method in its plain form: bisect the miss, freeze what cannot do better, repeat. */
  const plain = (count: number, rows: readonly IAutoMovieResolvedDuration[], tolerance: number): readonly number[] | null => {
    type Edge = readonly [number, number, number];
    const span = (row: IAutoMovieResolvedDuration, low: number, high: number): Edge[] => [[row.from, row.to, low], [row.to, row.from, -high]];
    const least = (make: (giving: number) => Edge[]): number => {
      if (reach(count, make(0)) !== null) return 0;
      let [low, high] = [0, 1];
      while (reach(count, make(high)) === null && high < 1e6) high *= 2;
      for (let step = 0; step < 50; ++step) {
        const middle = (low + high) / 2;
        if (reach(count, make(middle)) === null) low = middle;
        else high = middle;
      }
      return high;
    };
    const begin = Array.from({ length: count }, (_, at): Edge => [0, at, 0]);
    const bounds = (giving: number): Edge[] => [...begin, ...rows.flatMap((row) => span(row, row.least - giving, row.most + giving))];
    const giving = least(bounds);
    if (giving > tolerance) return null;
    const hard = bounds(giving);
    const layerOf = (row: IAutoMovieResolvedDuration): number =>
      row.prefers !== null ? 1 : row.limit !== null && row.least > -Infinity ? 2 : row.most <= 0 ? 3 : 0;
    for (const layer of [1, 2, 3]) {
      let open = rows.filter((row) => layerOf(row) === layer).map((row) => {
        const wish = layer === 1 ? Number(row.prefers) : layer === 2 ? row.least : row.most;
        const target = Math.min(row.most, Math.max(row.least, wish));
        return { row, target, weight: Math.max(Math.abs(target), tolerance) };
      });
      while (open.length > 0) {
        const make = (miss: number): Edge[] =>
          [...hard, ...open.flatMap(({ row, target, weight }) => span(row, target - miss * weight, target + miss * weight))];
        const miss = least(make);
        const way = reach(count, make(miss + 1e-10))!;
        open = open.filter(({ row, target, weight }) => {
          const [low, high] = [way[row.from][row.to], -way[row.to][row.from]];
          if (miss > 0 && Math.max(low - target, target - high) < miss * weight - 1e-7) return true;
          hard.push(...span(row, low - 1e-9, high + 1e-9));
          return false;
        });
      }
    }
    return reach(count, hard)![0];
  };

  test("bounds in both directions can be met exactly when some whole seconds meet them", (): void => {
    const steps = [-2, -1, 0, 1, 2];
    for (const a of steps) for (const b of steps) for (const c of steps) {
      // Two moments from 2 s before a stated one up to a and b after it, the second at least c after the first.
      const possible = steps.some((x) => x <= a && steps.some((y) => y <= b && y - x >= c));
      const result = solve([...free(0), moment(5), ...free(2).slice(2)], [bound(2, 3, -2, a), bound(2, 4, -2, b), bound(3, 4, c, Infinity)]);
      assert.equal(result.success, possible, `${a} ${b} ${c}`);
      assert.ok(result.value.seconds.every((second) => Math.abs(second) <= 10), `${a} ${b} ${c}`);
    }
  });

  test("random bounds and wishes give the times of the plain method, in any order", (): void => {
    let state = 1;
    const draw = (from: number, to: number): number => {
      state = (Math.imul(state, 48271) >>> 0) % 2147483647;
      return from + (state % (to - from + 1));
    };
    let excluded = 0;
    for (let network = 0; network < NETWORKS; ++network) {
      const count = draw(3, 8);
      const truth = Array.from({ length: count }, (_, at) => (at === 0 ? 0 : draw(0, 80) / 10));
      const rows = Array.from({ length: draw(count - 1, 2 * count) }, (): IAutoMovieResolvedDuration => {
        const from = draw(0, count - 1);
        const to = (from + draw(1, count - 1)) % count;
        const span = truth[to] - truth[from] + (draw(1, 20) === 1 ? draw(-10, 10) / 10 : 0);
        const kind = draw(0, 3);
        const low = kind === 1 ? -Infinity : kind === 2 ? span : span - draw(0, 20) / 10;
        const high = kind === 0 ? Infinity : kind === 2 ? span : span + draw(0, 20) / 10;
        const row = bound(from, to, low, high, draw(0, 1) === 0 ? draw(-20, 60) / 10 : null);
        return draw(0, 3) === 0 ? { ...row, limit: limited(0, 1, 0).limit } : row;
      });
      const moments = [moment(0), ...truth.slice(1).map(() => moment())];
      const expected = plain(count, rows, 1e-3);
      const [first, turned] = [solve(moments, rows), solve(moments, [...rows].reverse())];
      assert.equal(first.success, expected !== null, `${network}`);
      assert.equal(turned.success, expected !== null, `${network}`);
      if (expected === null) {
        ++excluded;
        for (const { value: { seconds } } of [first, turned]) assert.ok(seconds.every((second) => second > -1e-3 && second < 100), `${network}`);
        continue;
      }
      expected.forEach((second, at) => {
        assert.ok(Math.abs(acceptStaged(first).seconds[at] - second) <= 1e-3, `${network}: ${at}`);
        assert.ok(Math.abs(acceptStaged(turned).seconds[at] - second) <= 1e-3, `${network}: ${at} turned`);
      });
    }
    assert.ok(excluded > 0 && excluded < NETWORKS / 2);
  });

  test("a midpoint bound limits a shift without breaking either nested share", () => {
    for (const sign of [-1, 1]) {
      const moments = [moment(0), moment(4), moment(), moved(sign * 0.2), share(2, 3, 0.5), share(2, 4, 0.5)];
      const limit = sign > 0 ? bound(0, 4, 0, 2) : bound(0, 4, 2, 4);
      const { seconds } = acceptStaged(solve(moments, [bound(0, 2, 1, 1), bound(2, 3, 0, Infinity, 2), limit]));
      near(seconds, [0, 4, 1, 3, 2, 1.5]);
      for (const i of [4, 5]) assert.equal(seconds[i], (seconds[2]! + seconds[i - 1]!) / 2);
    }
  });

  test("nested shares read each pair of parents once", () => {
    for (const count of [32, 64]) {
      let reads = 0;
      const moments = [moment(0), moment(1)];
      for (let i = 2; i < count; ++i) {
        const next = share(i - 2, i - 1, 0.5);
        moments.push({ ...next, get between() { ++reads; return next.between; } });
      }
      const weights = shareWeights(moments, moments.map(({ second }) => second));
      for (let i = count - 1; i >= 2; --i) {
        const row = weights(i);
        assert.equal(row.size, 2);
        assert.ok(Math.abs(row.get(0)! + row.get(1)! - 1) < 1e-15);
      }
      assert.ok(reads <= 2 * count);
    }
  });

  test("a small share of a long interval still meets the stated duration", () => {
    for (const end of [0.25, 281474976710656]) {
      const moments = [moment(0), moment(end), share(0, 1, 0.125 / end)];
      const result = acceptStaged(solve(moments, [bound(0, 2, 0.1, Infinity)]));
      assert.equal(result.seconds[2], 0.125);
      assert.deepEqual([...result.unmet], []);
    }
  });

  test("a self bound gives way on its stated side and leaves the other moments intact", () => {
    for (const row of [bound(2, 2, -Infinity, -1), bound(2, 2, 1, Infinity)]) {
      const { value, errors } = missStaged(solve(free(1), [bound(0, 2, 1, 1), row]));
      near(value.seconds, [0, 0, 1]);
      assert.deepEqual([...value.unmet], [1]);
      assert.deepEqual(errors.map(({ kind }) => kind), ["conflict"]);
      assert.doesNotMatch(errors[0]!.reason, /Infinity/);
    }
    near(acceptStaged(solve(free(1), [bound(0, 2, 1, 1), bound(2, 2, 0, 0)])).seconds, [0, 0, 1]);
  });

  test("an underflowed slack advances to the rounding of the actual seconds", () => {
    for (const tolerance of [Number.MIN_VALUE, 2.2250738585072014e-308]) {
      const { value, errors } = missStaged(AutoMovieKinematicsMomentTimes.solve({
        moments: free(0), durations: [bound(0, 1, 1, Infinity)], tolerance, events: [], wanted: [], cuts: [],
      }));
      assert.deepEqual(errors.map(({ kind }) => kind), ["range"]);
      near(value.seconds, [0, 1]);
    }
  });

  test("no-op cuts and unaffected components avoid re-solving and match fresh calls across edits and restore", () => {
    // Component A: moments 0 -> 3 (ends at 2s) and cut moment 2 (event at 5s > 2s, so cutting [0, 3] is a no-op).
    // Component B: moments 4 -> 5 disconnected from A.
    const baseMoments = [moment(0), moment(10), moment(null), moment(null), moment(2), moment(null)];
    const runWithCut = (cuts: readonly AutoMovieKinematicsMomentTimes.ICut[]) => {
      let reads = 0;
      const rawB = bound(4, 5, 3, 3);
      const watchedB: IAutoMovieResolvedDuration = {
        ...rawB,
        get least() {
          ++reads;
          return rawB.least;
        },
      };
      const result = acceptStaged(AutoMovieKinematicsMomentTimes.solve({
        moments: baseMoments,
        durations: [bound(0, 3, 2, 2), watchedB],
        tolerance: 1e-3,
        events: [{ moment: 2, second: 5 }],
        wanted: [],
        cuts,
      }));
      return { result, reads };
    };
    const baseline = runWithCut([]);
    const withNoOpCut = runWithCut([{ moment: 2, from: 0, to: 3 }]);
    // A no-op cut adds zero extra reads on the disconnected component B.
    assert.equal(withNoOpCut.reads, baseline.reads);
    near(withNoOpCut.result.seconds, [0, 10, 5, 2, 2, 5]);
    const edited = acceptStaged(AutoMovieKinematicsMomentTimes.solve({
      moments: baseMoments,
      durations: [bound(0, 3, 4, 4), bound(4, 5, 3, 3)],
      tolerance: 1e-3,
      events: [{ moment: 2, second: 5 }],
      wanted: [],
      cuts: [],
    }));
    near(edited.seconds, [0, 10, 5, 4, 2, 5]);
    const restored = acceptStaged(AutoMovieKinematicsMomentTimes.solve({
      moments: baseMoments,
      durations: [bound(0, 3, 2, 2), bound(4, 5, 3, 3)],
      tolerance: 1e-3,
      events: [{ moment: 2, second: 5 }],
      wanted: [],
      cuts: [{ moment: 2, from: 0, to: 3 }],
    }));
    near(restored.seconds, [...withNoOpCut.result.seconds]);
  });
});
