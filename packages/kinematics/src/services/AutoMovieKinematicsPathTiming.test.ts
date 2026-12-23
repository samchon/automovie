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
});
