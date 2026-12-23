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
});
