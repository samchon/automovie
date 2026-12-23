import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedMoment,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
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
  ): IAutoMovieStagingResult<AutoMovieKinematicsMomentTimes.ITimes> =>
    AutoMovieKinematicsMomentTimes.solve({ moments, durations, tolerance: 1e-3, events, wanted, cuts: [] });
  const near = (actual: ArrayLike<number>, expected: readonly number[]): void =>
    expected.forEach((second, index) => assert.ok(Math.abs((actual[index] ?? Number.NaN) - second) < 1e-6, `${index}`));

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
    missed.forEach((miss) => assert.ok(Math.abs(miss.by - 0.5) < 1e-6));
  });

  test("contradicting bounds are named as one ring", (): void => {
    const errors = refuseStaged(solve(
      [moment(0), moment(), moment()], [bound(0, 2, 2, Infinity), bound(2, 1, 2, Infinity), bound(0, 1, 0, 3), bound(0, 1, 0, 9)],
    ));
    assert.equal(errors.length, 1);
    assert.equal(errors[0]?.kind, "conflict");
    for (const name of ["0-2", "2-1", "0-1"]) assert.ok(errors[0]?.reason.includes(name));
  });

  test("a ring that misses less than the tolerance is no contradiction", (): void => {
    acceptStaged(solve([moment(0), moment(), moment()], [bound(0, 2, 0.1, 0.1), bound(2, 1, 0.2, 0.2), bound(0, 1, 0.3000001, 0.3000001)]));
  });

  test("what waits for an event that never comes does not happen", (): void => {
    const { seconds } = acceptStaged(solve(
      [moment(0), moment(4), moment(), moment()], [bound(2, 3, 1, 1)], [{ moment: 2, second: null }],
    ));
    assert.ok(Number.isNaN(seconds[2]) && Number.isNaN(seconds[3]));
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
    assert.ok(Math.abs(Number(error.value) - 0.8) < 1e-9);
    assert.ok(error.reason.includes("0.8 s"));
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
    assert.ok([3, 4, 5].every((late) => Number.isNaN(seconds[late])));
  });

  test("a form that is not solved yet is refused and never passed over", (): void => {
    const kinds = (answer: IAutoMovieStagingResult<unknown>): string[] => refuseStaged(answer).map(({ kind }) => kind);
    assert.deepEqual(kinds(solve([...free(0), { ...moment(), shift: 0.1 }], [])), ["unsupported"]);
    assert.deepEqual(kinds(solve([...free(0), { ...moment(), between: { from: 0, to: 1, share: 0.5 } }], [])), ["unsupported"]);
    assert.deepEqual(kinds(solve(free(1), [], [{ moment: 2, second: 1 }])), ["unsupported"]);
    assert.deepEqual(kinds(AutoMovieKinematicsMomentTimes.solve({ moments: free(1), durations: [], tolerance: 1e-3, events: [], wanted: [], cuts: [{ moment: 2, from: 0, to: 1 }] })), ["unsupported"]);
  });

  test("a tolerance below the rounding of the seconds is refused", (): void => {
    const [error] = refuseStaged(AutoMovieKinematicsMomentTimes.solve({
      moments: free(1), durations: [bound(0, 2, 1e6, Infinity)], tolerance: 1e-9, events: [], wanted: [], cuts: [],
    }));
    assert.equal(error.kind, "range");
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
    walk.missed.forEach(({ by }) => assert.ok(Math.abs(by + 0.11) < 1e-6));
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

  test("random bounds and wishes give the times of the plain method, in any order", (): void => {
    let state = 1;
    const draw = (from: number, to: number): number => {
      state = (Math.imul(state, 48271) >>> 0) % 2147483647;
      return from + (state % (to - from + 1));
    };
    let refused = 0;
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
        ++refused;
        continue;
      }
      expected.forEach((second, at) => {
        assert.ok(Math.abs(acceptStaged(first).seconds[at] - second) < 1e-5, `${network}: ${at}`);
        assert.ok(Math.abs(acceptStaged(turned).seconds[at] - second) < 1e-5, `${network}: ${at} turned`);
      });
    }
    assert.ok(refused > 0 && refused < NETWORKS / 2);
  });
});
