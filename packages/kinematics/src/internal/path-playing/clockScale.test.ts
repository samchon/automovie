import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsPathPlaying } from "../../services/AutoMovieKinematicsPathPlaying";
import { moveCurve } from "../curve-writing/moveCurve";
import { acceptStaged } from "../test/acceptStaged";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { keyedProgress } from "../way-playing/keyedProgress";
import { clearTurns } from "./clearTurns";
import { composeWay } from "./composeWay";
import { listWaySpans } from "./listWaySpans";
import { turnWay } from "./turnWay";

const clock = (end: number, speed: number, bend = 0): IAutoMovieStagedCurve => ({
  kind: "scalar", width: 1, times: Float64Array.of(0, end),
  coefficients: Float64Array.of(0, speed, bend, 0),
});

test("an independent keyed clock preserves the incoming and terminal frames", () => {
  const { progress } = keyedProgress({ start: 3, end: 7 }, 4, Float64Array.of(4, 5), Float64Array.of(6), new Float64Array());
  const result = acceptStaged(AutoMovieKinematicsPathPlaying.play({
    place: {
      kind: "place", width: 3, times: Float64Array.of(0, 0.5, 1),
      coefficients: Float64Array.of(1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 8, -2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
      terminal: Float64Array.of(12, 0, 0),
    },
    attitude: {
      kind: "attitude", width: 4, times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0),
      terminal: Float64Array.of(0, 0, 1, 0),
    },
    progress, begin: 0, heading: null, balance: null, bank: null,
    tolerance: { time: 1e-6, distance: 1e-6, angle: 0.01 },
  }));
  const frame = { position: { x: 4, y: 1, z: 0 }, rotation: { x: 0, y: 1, z: 0, w: 0 } };
  const place = moveCurve(result.place, frame);
  const attitude = moveCurve(result.attitude!, frame);
  const read = (second: number, side: "left" | "right") => {
    const values = new Float64Array(3);
    const rates = new Float64Array(3);
    const turn = new Float64Array(4);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(place, second, side, values, rates);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(attitude, second, side, turn);
    return [values[0], rates[0], turn[0], turn[1]];
  };
  assert.deepEqual(read(5, "left"), [2, -0.5, 0, 1]);
  assert.deepEqual(read(5, "right"), [-4, 0.5, 0, 1]);
  assert.deepEqual(read(7, "left"), [-3, 0.5, 0, 1]);
  assert.deepEqual(read(7, "right"), [-8, 0, 1, 0]);
  assert.deepEqual(read(8, "right"), [-8, 0, 1, 0]);
});

test.each([1, 8, 16])("playback writes each of %i short moves once before resting", (count) => {
  const h = 1e-110;
  const times = Float64Array.from([...Array.from({ length: count + 1 }, (_, i) => i * h), 2]);
  const data = new Float64Array(12 * (count + 1));
  for (let i = 0; i <= count; ++i) {
    data[12 * i] = i;
    if (i < count) data[12 * i + 2] = 1 / h / h;
  }
  let reads = 0;
  const coefficients = new Proxy(data, {
    get(target, key) {
      if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
      return Reflect.get(target, key, target);
    },
  });
  const result = acceptStaged(AutoMovieKinematicsPathPlaying.play({
    place: { kind: "place", width: 3, times, coefficients },
    progress: clock(2, 1), begin: 0, heading: null, attitude: null, balance: null, bank: null,
    tolerance: { time: 1e-6, distance: 1e-6, angle: 0.01 },
  }));
  assert.deepEqual(result.place.times, times);
  assert.ok(reads > 0 && reads <= 64 * (count + 1), String(reads));
  for (let i = 0; i < count; ++i) {
    const at = (i + 0.5) * h;
    assert.ok(Math.abs(evaluateStagedCurve(result.place, at)[0]! - i - 0.25) < 1e-12);
    assert.ok(Math.abs(evaluateStagedCurve(result.place, at, 1)[0]! * h - 1) < 1e-12);
  }
  assert.equal(evaluateStagedCurve(result.place, 1)[0], count);
});

test.each([8, 16])("keyed playback retains %i independent stretches when the cubic coefficient underflows", (count) => {
  const h = 2 ** 360;
  const times = Float64Array.from({ length: count + 1 }, (_, i) => i * h);
  const span = times[count]!;
  const { progress } = keyedProgress({ start: 0, end: span }, span, times, null, new Float64Array());
  const data = new Float64Array(12 * count);
  for (let i = 0; i < count; ++i)
    data.set([2 * i, 0, 3 * count * count, -2 * count * count * count], 12 * i);
  let reads = 0;
  const coefficients = new Proxy(data, {
    get(target, key) {
      if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
      return Reflect.get(target, key, target);
    },
  });
  const result = acceptStaged(AutoMovieKinematicsPathPlaying.play({
    place: { kind: "place", width: 3, times: Float64Array.from(times, (second) => second / span), coefficients },
    progress, begin: 0, heading: null, attitude: null, balance: null, bank: null,
    tolerance: { time: 1e-6, distance: 1e-6, angle: 0.01 },
  }));
  assert.ok(result.error.distance <= 1e-6);
  for (let i = 0; i < count; ++i) {
    for (const u of [0, 1 / 3, 1 / 2, 5 / 6]) {
      const actual = evaluateStagedCurve(result.place, (i + u) * h)[0]!;
      const expected = 2 * i + u * u * (3 - 2 * u);
      assert.ok(Math.abs(actual - expected) <= result.error.distance + 1e-13, JSON.stringify({ i, u, actual, expected, error: result.error }));
    }
  }
  assert.ok(reads >= count && reads <= 100 * count, String(reads));
  assert.ok(result.place.times.length <= 129 * count + 1);
  assert.equal(evaluateStagedCurve(result.place, span)[0], 2 * count - 1);
});

test.each([1e-90, 1e90])("the quartic error follows progress over %d seconds", (h) => {
  const result = composeWay(clock(1, 0, 1), clock(h, 0, 1 / h / h), 0, 1e-4);
  assert.ok(typeof result !== "number");
  // The exact error on n equal intervals for (t/h)^4 is 1/(16 n^4).
  assert.equal(result.curve.times.length - 1, 5);
  assert.ok(Math.abs(result.error - 1e-4) < 1e-16);
  for (let i = 0; i <= 10; ++i) {
    const u = i / 10;
    assert.ok(Math.abs(evaluateStagedCurve(result.curve, u * h)[0]! - u * u * u * u) <= result.error + 1e-14);
  }
});

test.each([1e-90, 1e90])("a turning frame keeps its arc over %d seconds", (h) => {
  const frame: IAutoMovieStagedCurve = {
    kind: "attitude", width: 4, times: Float64Array.of(0, 1),
    coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0),
  };
  const result = turnWay(frame, null, [{ axis: { x: 0, y: 1, z: 0 }, angle: clock(h, 180 / h) }], clock(h, 0), 0, 1e-5);
  assert.ok(typeof result !== "number");
  assert.equal(result.curve.times.length, 8);
  const [, y, , w] = evaluateStagedCurve(result.curve, h / 2);
  assert.ok(Math.abs(y! - Math.SQRT1_2) <= 1e-5 && Math.abs(w! - Math.SQRT1_2) <= 1e-5);
});

test("a turning frame keeps its arc when cubic rates no longer fit in seconds", () => {
  const h = 2 ** 360;
  const frame: IAutoMovieStagedCurve = {
    kind: "attitude", width: 4, times: Float64Array.of(0, 1),
    coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0),
  };
  const result = turnWay(frame, null, [{ axis: { x: 0, y: 1, z: 0 }, angle: clock(h, 180 / h) }], clock(h, 0), 0, 1e-5);
  assert.ok(typeof result !== "number");
  const [, y, , w] = evaluateStagedCurve(result.curve, h / 2);
  assert.ok(Math.abs(y! - Math.SQRT1_2) <= result.error && Math.abs(w! - Math.SQRT1_2) <= result.error);
});

test("an unrepresentable timed quadratic cannot claim exact playback", () => {
  const h = 2 ** 550;
  assert.equal(typeof composeWay(clock(1, 0, 1), clock(h, 1 / h), 0, 1e-5), "number");
});

test("an unrepresentable timed cubic reports failure instead of writing an infinite rate", () => {
  const cubic = { ...clock(1, 0), coefficients: Float64Array.of(0, 0, 0, 1) };
  assert.equal(typeof composeWay(cubic, clock(1e-110, 1e110), 0, 1e-5), "number");
});

test("a short attitude with a constant unit component needs no cuts", () => {
  const h = 1e-110;
  const curve: IAutoMovieStagedCurve = {
    kind: "attitude", width: 4, times: Float64Array.of(0, h),
    coefficients: Float64Array.of(0, 0.1 / h, -0.1 / h / h, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0),
  };
  const answer = clearTurns(curve);
  assert.equal(answer.undecided, null);
  assert.equal(answer.passed, null);
  assert.equal(answer.curve, curve);
});

test("a quadratic clock keeps its crossing even when the speed squared overflows", () => {
  const progress = clock(1e-160, 1e160, 1e300);
  const path = { ...clock(1, 1), times: Float64Array.of(0, 0.5, 1), coefficients: Float64Array.of(0, 1, 0, 0, 0.5, 1, 0, 0) };
  const spans = listWaySpans(path, progress);
  assert.equal(spans.length, 2);
  assert.ok(Math.abs(spans[0]!.to * 1e160 - 0.5) <= Number.EPSILON);
});
