import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryTolerance,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IFittedBefore } from "./IFittedBefore";
import { fitCurve } from "./fitCurve";
import { fitTurning } from "./fitTurning";

test("a rounded quarter supplies the actual child midpoint beside a cut", () => {
  const step = Number.EPSILON;
  const start = 1;
  const end = start + 7 * step;
  const times: number[] = [];
  const answer = fitCurve({
    kind: "scalar", seconds: [start, end], tolerance: 0.001, name: "A short lift",
    tell: ({ reason }) => assert.fail(reason),
    read(second, side) {
      assert.ok(second < end || (second === end && side === "left"));
      const t = (second - start) / step;
      times.push(t);
      const rise = Math.max(0, t - 4);
      return { success: true, value: { values: Float64Array.of(rise * rise), rates: Float64Array.of(2 * rise / step) } };
    },
  });
  assert.ok(answer.success);
  assert.deepEqual([...answer.value.times], [start, start + 4 * step, end]);
  assert.equal(times.filter((t) => t === 6).length, 1);
  const out = new Float64Array(1);
  for (let i = 0; i <= 7; ++i) {
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(answer.value, start + i * step, "right", out);
    assert.equal(out[0], [0, 0, 0, 0, 0, 1, 4, 9][i]);
  }
});

test("a speed limit alone covers slow motion and leaves a faster excursion open", () => {
  for (const speed of [0.002, 2]) {
    const open: number[] = [];
    const fitted = fitCurve({
      kind: "scalar", seconds: [0, 1], tolerance: 0.001, shortest: 0.1,
      name: "A moving coordinate", tell: ({ reason }) => assert.fail(reason),
      bound: () => Float64Array.of(1, speed, Infinity, Infinity, Infinity),
      open: (start, end) => { open.push(start, end); },
      read: (t) => ({ success: true, value: {
        values: Float64Array.of(0.002 * t), rates: Float64Array.of(0.002),
      } }),
    });
    assert.ok(fitted.success);
    if (speed === 0.002) {
      assert.equal(fitted.value.times.length, 2);
      assert.deepEqual(open, []);
    } else assert.deepEqual(open, [0, 1]);
  }
});

test("proof-limit exhaustion retains the best pieces, reports the hull and bounds reads", (): void => {
  const loose = (): Float64Array => Float64Array.of(0, 2, Infinity, Infinity, Infinity);
  const tight = (): Float64Array => Float64Array.of(0, 0, 0, 0, 0);
  const linear = (second: number) => ({
    success: true as const,
    value: { values: Float64Array.of(second), rates: Float64Array.of(1) },
  });
  // One unit span: four proof halvings stop at sixteen leaves, not the cumulative stop.
  let reads = 0;
  const hulls: number[][] = [];
  const one = fitCurve({
    kind: "scalar", seconds: [0, 1], tolerance: 1e-3, shortest: 1 / 32,
    name: "One span", tell: ({ reason }) => assert.fail(reason),
    bound: loose, open: (start, end) => { hulls.push([start, end]); },
    read: (second) => { ++reads; return linear(second); },
  });
  assert.ok(one.success);
  assert.deepEqual(hulls, [[0, 1]]);
  assert.ok(one.value.times.length - 1 >= 16);
  assert.ok(reads <= 2 + 3 * 31 + 16, `reads=${reads}`);
  for (const t of [0, 0.25, 0.5, 0.75, 1]) {
    const out = new Float64Array(1);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(one.value, t, t === 1 ? "left" : "right", out);
    assert.ok(Math.abs(out[0]! - t) <= 1e-3, `${t}: ${out[0]}`);
  }
  // Two consecutive unit spans: the cumulative open-piece stop leaves the next span as one node.
  reads = 0;
  const twoHulls: number[][] = [];
  const two = fitCurve({
    kind: "scalar", seconds: [0, 1, 2], tolerance: 1e-3, shortest: 1 / 32,
    name: "Two spans", tell: ({ reason }) => assert.fail(reason),
    bound: loose, open: (start, end) => { twoHulls.push([start, end]); },
    read: (second) => { ++reads; return linear(second); },
  });
  assert.ok(two.success);
  assert.deepEqual(twoHulls, [[0, 2]]);
  assert.ok(reads <= 4 + 3 * 32 + 17, `reads=${reads}`);
  for (const t of [0, 0.5, 1, 1.5, 2]) {
    const out = new Float64Array(1);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(two.value, t, t === 2 ? "left" : "right", out);
    assert.ok(Math.abs(out[0]! - t) <= 1e-3, `${t}: ${out[0]}`);
  }
  // A kept prefix does not extend the open hull of the later span.
  const beforeHull: number[][] = [];
  const prefix = fitCurve({
    kind: "scalar", seconds: [0, 1], tolerance: 1e-3,
    name: "Prefix", tell: ({ reason }) => assert.fail(reason),
    bound: tight, open: (start, end) => { beforeHull.push([start, end]); },
    read: linear,
  });
  assert.ok(prefix.success);
  assert.deepEqual(beforeHull, []);
  const later: number[][] = [];
  const combined = fitCurve({
    kind: "scalar", seconds: [0, 1, 2], tolerance: 1e-3, shortest: 1 / 32,
    name: "Kept prefix", tell: ({ reason }) => assert.fail(reason),
    bound: loose, open: (start, end) => { later.push([start, end]); },
    before: { seconds: [0, 1], curves: prefix.value, isSame: (start, end) => start === 0 && end === 1 },
    read: linear,
  });
  assert.ok(combined.success);
  assert.deepEqual(later, [[1, 2]]);
  // Tight-bound control: one piece per span and no open hull.
  const controlHulls: number[][] = [];
  let controlReads = 0;
  const control = fitCurve({
    kind: "scalar", seconds: [0, 1, 2], tolerance: 1e-3,
    name: "Tight", tell: ({ reason }) => assert.fail(reason),
    bound: tight, open: (start, end) => { controlHulls.push([start, end]); },
    read: (second) => { ++controlReads; return linear(second); },
  });
  assert.ok(control.success);
  assert.equal(control.value.times.length, 3);
  assert.deepEqual(controlHulls, []);
  assert.ok(controlReads <= 6, `controlReads=${controlReads}`);
});

test("bounded acceleration covers velocity and its change only within their own budgets", () => {
  for (const [rate, change, covered] of [[0.006, 0.05, true], [1e-7, 0.05, false], [0.006, 1e-7, false]] as const) {
    const open: number[] = [];
    const fitted = fitCurve({
      kind: "scalar", seconds: [0, 1], tolerance: 0.001, shortest: 0.1, rate, change,
      name: "A slow acceleration", tell: ({ reason }) => assert.fail(reason),
      bound: () => Float64Array.of(1, 0.02, 0.02, Infinity, Infinity),
      open: (start, end) => { open.push(start, end); },
      read: (t) => ({ success: true, value: {
        values: Float64Array.of(0.01 * t * t), rates: Float64Array.of(0.02 * t),
      } }),
    });
    assert.ok(fitted.success);
    if (covered) assert.equal(fitted.value.times.length, 2);
    assert.deepEqual(open, covered ? [] : [0, 1]);
  }
});

test("jerk bounds drift and change across a gap with loose acceleration bounds", () => {
  for (const jerk of [0.001, 1e6]) {
    const open: number[] = [];
    const fitted = fitCurve({
      kind: "scalar", seconds: [0, 1], tolerance: 0.001, shortest: 0.1, rate: 0.001, change: 0.001,
      name: "Uniform acceleration", tell: ({ reason }) => assert.fail(reason),
      bound: () => Float64Array.of(10, 20, 20, jerk, Infinity),
      open: (start, end) => { open.push(start, end); },
      read: (t) => ({ success: true, value: { values: Float64Array.of(10 * t * t), rates: Float64Array.of(20 * t) } }),
    });
    assert.ok(fitted.success);
    if (jerk === 0.001) assert.equal(fitted.value.times.length, 2);
    assert.deepEqual(open, jerk === 0.001 ? [] : [0, 1]);
  }
});

test("a frame with bounded acceleration needs no fourth derivative for its position", () => {
  let reads = 0;
  const answer = fitCurve({
    kind: "place", seconds: [0, 1], tolerance: 0.001, name: "A fast translation",
    tell: ({ reason }) => assert.fail(reason),
    open: () => assert.fail("The acceleration bounds all four gaps."),
    bound: () => Float64Array.of(21, 21, 0.02, Infinity, Infinity),
    read(second) {
      ++reads;
      return { success: true, value: {
        values: Float64Array.of(20 * second, 0.01 * second * second, 0),
        rates: Float64Array.of(20, 0.02 * second, 0),
      } };
    },
  });
  assert.ok(answer.success);
  assert.equal(reads, 5);
  assert.equal(answer.value.times.length, 2);
  const out = new Float64Array(3);
  for (let i = 0; i < 257; ++i) {
    const at = (i + 0.5) / 257;
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(answer.value, at, "right", out);
    assert.ok(Math.hypot(out[0]! - 20 * at, out[1]! - 0.01 * at * at, out[2]!) <= 0.001);
  }
});

/** The components of a movement at one second with their change per second. */
interface INumbers {
  readonly values: readonly number[];
  readonly rates: readonly number[];
}

/** A tremor of 1 mm at 40 rad/s, whose speed is up to 0.04 m/s. */
const [WIDTH, FREQUENCY]: readonly [number, number] = [0.001, 40];

/** The curve of the tremor over a second, by the errors of its value and of its speed. */
function fit(tolerance: number, rate?: number): IAutoMovieStagedCurve {
  const curve = fitCurve({
    kind: "scalar", seconds: [0, 1], tolerance, ...(rate === undefined ? {} : { rate }), name: "A tremor", tell: ({ reason }) => assert.fail(reason),
    read: (second) => ({
      success: true,
      value: { values: Float64Array.of(WIDTH * AutoMovieGeometryMath.sin(FREQUENCY * second)), rates: Float64Array.of(WIDTH * FREQUENCY * AutoMovieGeometryMath.cos(FREQUENCY * second)) },
    }),
  });
  assert.ok(curve.success);
  return curve.value;
}

/** The greatest error of the speed of a curve. */
function missedBy(curve: IAutoMovieStagedCurve): number {
  const [value, rate]: readonly [Float64Array, Float64Array] = [new Float64Array(1), new Float64Array(1)];
  return Math.max(...Array.from({ length: 1000 }, (_, index) => {
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, index / 1000, "right", value, rate, 0);
    return Math.abs(rate[0]! - WIDTH * FREQUENCY * AutoMovieGeometryMath.cos((FREQUENCY * index) / 1000));
  }));
}

describe("A curve of a movement that is known at every second", (): void => {
  test("a movement at rest at both ends and the middle can still miss by two millimetres", (): void => {
    const fitted = fitCurve({
      kind: "scalar", seconds: [0, 1], tolerance: 0.001, name: "Two rises", tell: ({ reason }) => assert.fail(reason),
      read: (t) => {
        const q: number = t * (1 - t) * (t - 0.5);
        const rate: number = (1 - 2 * t) * (t - 0.5) + t * (1 - t);
        return { success: true, value: { values: Float64Array.of(q * q), rates: Float64Array.of(2 * q * rate) } };
      },
    });
    assert.ok(fitted.success);
    for (const t of [0.25, 0.75]) {
      const value = new Float64Array(1);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(fitted.value, t, "right", value, new Float64Array(1), 0);
      assert.ok(Math.abs(value[0]! - 9 / 4096) <= 0.001);
    }
  });

  test("is read anew only between the seconds in which it moves otherwise than before", (): void => {
    const reads: number[] = [];
    // An attitude that turns slowly, and between the first and the second second `turns` whole times more.
    const lay = (turns: number, seconds: readonly number[], before?: IFittedBefore<IAutoMovieStagedCurve>): IAutoMovieStagedCurve => {
      reads.length = 0;
      const curve = fitCurve({
        kind: "attitude", seconds, tolerance: 1e-4, name: "A turn", tell: ({ reason }) => assert.fail(reason), ...(before === undefined ? {} : { before }),
        read: (second) => {
          reads.push(second);
          const u: number = 1 < second && second <= 2 ? second - 1 : 0;
          const half: number = 0.15 * second + (second === 2 ? 0 : Math.PI * turns * u * u * (3 - 2 * u));
          const rate: number = 0.15 + Math.PI * turns * 6 * u * (1 - u);
          return { success: true, value: { values: Float64Array.of(0, AutoMovieGeometryMath.sin(half), 0, AutoMovieGeometryMath.cos(half)), rates: Float64Array.of(0, rate * AutoMovieGeometryMath.cos(half), 0, -rate * AutoMovieGeometryMath.sin(half)) } };
        },
      });
      assert.ok(curve.success);
      return curve.value;
    };
    const plain = ({ times, coefficients }: IAutoMovieStagedCurve): readonly (readonly number[])[] => [[...times], Array.from(coefficients, (one) => one + 0)];
    const seconds: readonly number[] = [0, 0.5, 1, 2, 3, 4];
    const quiet: IAutoMovieStagedCurve = lay(0, seconds);
    const isSame = (start: number, end: number): boolean => end <= 1 || 2 <= start;
    // One whole turn brings the other form of every later attitude, two bring the same one.
    for (const turns of [1, 2])
      for (const next of [seconds, [0, 0.5, 1, 1.5, 2, 3, 4], [0, 1, 2, 3, 4]]) {
        const fresh: IAutoMovieStagedCurve = lay(turns, next);
        const again: IAutoMovieStagedCurve = lay(turns, next, { seconds, curves: quiet, isSame });
        assert.deepEqual(plain(again), plain(fresh));
        // Neighbours that did not stand beside each other before are written anew as well.
        const [from, to]: readonly [number, number] = next.includes(0.5) ? [1, 2] : [0, 2];
        assert.ok(reads.length > 0 && reads.every((second) => from <= second && second <= to), String(reads));
      }
  });

  test("rounding a tiny displacement cannot reverse or bend the fitted velocity", (): void => {
    const start = 1;
    const length = 4 * Number.EPSILON;
    for (const [origin, linear, square] of [[1e9, 0, 0], [1, 0.25, 0], [1, 0, 1]] as const) {
      const speed = (u: number): number => 0.25 + u * (linear + square * u);
      const value = (u: number): number => origin + length * u * (0.25 + u * (linear / 2 + square * u / 3));
      let reads = 0;
      const fitted = fitCurve({
        kind: "scalar", seconds: [start, start + length], tolerance: 1e-6, shortest: 0.001,
        name: "A short movement", tell: ({ reason }) => assert.fail(reason),
        read: (second) => {
          ++reads;
          const u = (second - start) / length;
          return { success: true, value: { values: Float64Array.of(value(u)), rates: Float64Array.of(speed(u)) } };
        },
      });
      assert.ok(fitted.success);
      assert.equal(reads, 5);
      assert.deepEqual(Array.from(fitted.value.times), [start, start + length]);
      for (const u of [0, 0.25, 0.5, 0.75, 1]) {
        const place = new Float64Array(1);
        const rate = new Float64Array(1);
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(fitted.value, start + u * length, u === 1 ? "left" : "right", place, rate);
        assert.equal(place[0], value(u));
        assert.equal(rate[0], speed(u));
      }
    }
  });

  describe("between two knots that differ by rounding", (): void => {
    // Two limbs of a body have a knot there, each found for itself.
    const [first, second]: readonly [number, number] = [0.4, 0.4 + 5e-14];
    // Numbers that come through a chain of links are rounded as its frames are, also beside zero.
    const chained = (value: number): number => value + 8 - 8;
    const SPEED = 0.3;
    const { cos, sin } = AutoMovieGeometryMath;
    const places = (x: number, z: number) => (time: number): INumbers => ({
      values: [x + SPEED * time, 0.5, z - SPEED * time], rates: [SPEED, 0, -SPEED],
    });
    const lay = (kind: IAutoMovieStagedCurve["kind"], movement: (time: number) => INumbers): IAutoMovieStagedCurve => {
      const fitted = fitCurve({
        kind, seconds: [0, first, second, 1], tolerance: 1e-3, shortest: 1e-3, name: "A chain", tell: ({ reason }) => assert.fail(reason),
        read: (time) => {
          const { values, rates } = movement(time - first);
          return { success: true, value: { values: Float64Array.from(values, chained), rates: Float64Array.from(rates) } };
        },
      });
      assert.ok(fitted.success);
      return fitted.value;
    };

    test.each<[string, IAutoMovieStagedCurve["kind"], (time: number) => INumbers]>([
      ["a scalar beside zero", "scalar", (time) => ({ values: [SPEED * time], rates: [SPEED] })],
      ["a scalar far from zero", "scalar", (time) => ({ values: [0.7 + SPEED * time], rates: [SPEED] })],
      ["a place that passes zero", "place", places(0, 0.7)],
      ["an attitude that passes zero", "attitude", (time) => ({
        values: [0, sin(SPEED * time), 0, cos(SPEED * time)], rates: [0, SPEED * cos(SPEED * time), 0, -SPEED * sin(SPEED * time)],
      })],
    ])("%s keeps its even speed", (_, kind, movement): void => {
      const curve: IAutoMovieStagedCurve = lay(kind, movement);
      const [value, rate]: readonly [Float64Array, Float64Array] = [new Float64Array(curve.width), new Float64Array(curve.width)];
      for (const share of [0, 0.25, 0.5, 0.75, 1]) {
        const time: number = first + share * (second - first);
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, time, share === 1 ? "left" : "right", value, rate, 0);
        for (const [axis, wanted] of movement(time - first).rates.entries())
          assert.ok(Math.abs(rate[axis]! - wanted) <= 1e-9, `${share} of the way, component ${axis}: ${rate[axis]} instead of ${wanted}`);
      }
    });

    test("a jump stays a jump", (): void => {
      const JUMP = 0.005;
      const curve: IAutoMovieStagedCurve = lay("scalar", (time) => ({
        values: [JUMP * Math.min(1, Math.max(0, time / (second - first)))], rates: [0],
      }));
      const value: Float64Array = new Float64Array(1);
      for (const [time, side, wanted] of [[first, "right", 0], [second, "left", JUMP], [second, "right", JUMP]] as const) {
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, time, side, value);
        assert.ok(Math.abs(value[0]! - wanted) <= 1e-12, `${value[0]} instead of ${wanted} on the ${side}`);
      }
    });
  });

  test("a tremor below the error of a place is followed where its speed is asked for", (): void => {
    const [loose, rate]: readonly [IAutoMovieStagedCurve, number] = [fit(0.05), 0.002];
    assert.equal(loose.times.length, 2);
    assert.ok(missedBy(loose) > rate);
    // A cubic is compared near the places at which its speed errs most, so little is missed between them.
    assert.ok(missedBy(fit(0.05, rate)) <= 1.1 * rate);
  });

  test("the change of a speed is compared only over a time in which the digits of the places show one", (): void => {
    const [bent, start]: readonly [number, number] = [0.02, 0.96];
    // What comes through a chain of links has lost the digits below those of its frames.
    const chained = (value: number): number => value + 64 - 64;
    for (const [length, isFollowed] of [[2e-12, false], [0.5, true]] as const) {
      const curve = fitCurve({
        kind: "scalar", seconds: [start, start + length], tolerance: 0.001, shortest: 0.001, change: bent, name: "A quartic", tell: ({ reason }) => assert.fail(reason),
        read: (second) => ({
          success: true,
          value: { values: Float64Array.of(chained(0.3 * second + 0.1 * AutoMovieGeometryMath.pow(second, 4))), rates: Float64Array.of(chained(0.3 + 0.4 * AutoMovieGeometryMath.pow(second, 3))) },
        }),
      });
      assert.ok(curve.success);
      assert.equal(curve.value.times.length > 2, isFollowed, `${length} s`);
    }
  });

  test("fitCurve and fitTurning stop on a kink stall or time floor without runaway halving", (): void => {
    let curveReads: number = 0;
    const curveFindings: number[] = [];
    const jumped = fitCurve({
      kind: "scalar",
      seconds: [0, 1],
      tolerance: 0.001,
      shortest: 0.001,
      name: "A jump",
      tell: (finding) => curveFindings.push(Number(finding.value)),
      read: (second) => {
        ++curveReads;
        return {
          success: true,
          value: { values: Float64Array.of(second < 0.5 ? 0 : 1), rates: Float64Array.of(0) },
        };
      },
    });
    assert.ok(jumped.success);
    assert.equal(curveFindings.length, 1);
    assert.ok(curveReads < 40, `expected bounded reads on kink, got ${curveReads}`);

    let turningReads: number = 0;
    const turningFindings: number[] = [];
    const turning = fitTurning(
      [0, 1],
      (second) => {
        ++turningReads;
        const step: number = second < 0.5 ? 0 : 2;
        return {
          success: true,
          value: {
            mass: 10,
            centre: { x: 0, y: 0, z: 0 },
            velocity: { x: 0, y: 0, z: 0 },
            turning: { x: step, y: 0, z: 0 },
          },
        };
      },
      9.81,
      0.001,
      (finding) => turningFindings.push(Number(finding.value)),
      0.001,
    );
    assert.ok(turning.success);
    assert.equal(turningFindings.length, 1);
    assert.ok(turningReads < 120, `expected bounded reads on turning kink, got ${turningReads}`);
  });

  test("fitCurve and fitTurning accurately resolve localized smooth Gaussian pulses without stalling", (): void => {
    const center: number = 0.5;
    const sigma: number = 0.03;
    const gaussian = (t: number): number => {
      const offset = (t - center) / sigma;
      return AutoMovieGeometryMath.exp(-offset * offset);
    };
    const gaussianRate = (t: number): number =>
      (-2 * (t - center) / (sigma * sigma)) * gaussian(t);

    const curve = fitCurve({
      kind: "scalar",
      seconds: [0, 1],
      tolerance: 0.001,
      shortest: 0.0005,
      name: "A localized pulse",
      tell: ({ reason }) => assert.fail(`unexpected stall finding: ${reason}`),
      read: (second) => ({
        success: true,
        value: {
          values: Float64Array.of(gaussian(second)),
          rates: Float64Array.of(gaussianRate(second)),
        },
      }),
    });
    assert.ok(curve.success);
    const sample: Float64Array = new Float64Array(1);
    for (let i: number = 0; i <= 200; ++i) {
      const t: number = i / 200;
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve.value, t, "right", sample);
      assert.ok(
        Math.abs(sample[0]! - gaussian(t)) <= 0.002,
        `pulse miss at t=${t}: ${sample[0]} vs ${gaussian(t)}`,
      );
    }

    const turning = fitTurning(
      [0, 1],
      (second) => ({
        success: true,
        value: {
          mass: 10,
          centre: { x: 0, y: 0, z: 0 },
          velocity: { x: 0, y: 0, z: 0 },
          turning: { x: 5 * gaussian(second), y: 0, z: 0 },
        },
      }),
      9.81,
      0.005,
      ({ reason }) => assert.fail(`unexpected turning stall finding: ${reason}`),
      0.0005,
    );
    assert.ok(turning.success);
    const turnVal: Float64Array = new Float64Array(3);
    for (let i: number = 0; i <= 200; ++i) {
      const t: number = i / 200;
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(turning.value, t, "right", turnVal);
      assert.ok(
        Math.abs(turnVal[0]! - 5 * gaussian(t)) <= 0.05,
        `localized turning miss at t=${t}: ${turnVal[0]} vs ${5 * gaussian(t)}`,
      );
    }
  });

  test("fitCurve uses exactly 4L + 1 reads on a single dyadic span (5 for exact cubic) and grows past 16 pieces", (): void => {
    let cubicReads: number = 0;
    const exactCubic = fitCurve({
      kind: "scalar",
      seconds: [0, 1],
      tolerance: 1e-6,
      name: "Exact cubic",
      tell: ({ reason }) => assert.fail(reason),
      read: (t) => {
        ++cubicReads;
        return {
          success: true,
          value: {
            values: Float64Array.of(1 + 2 * t - 3 * t * t + 4 * t * t * t),
            rates: Float64Array.of(2 - 6 * t + 12 * t * t),
          },
        };
      },
    });
    assert.equal(exactCubic.success, true);
    assert.equal(exactCubic.value.times.length - 1, 1);
    assert.equal(cubicReads, 5);

    let splitReads: number = 0;
    const highFreq = fitCurve({
      kind: "scalar",
      seconds: [0, 1],
      tolerance: 1e-4,
      name: "High frequency wave",
      tell: ({ reason }) => assert.fail(reason),
      read: (t) => {
        ++splitReads;
        const w: number = 6 * Math.PI;
        return {
          success: true,
          value: {
            values: Float64Array.of(AutoMovieGeometryMath.sin(w * t)),
            rates: Float64Array.of(w * AutoMovieGeometryMath.cos(w * t)),
          },
        };
      },
    });
    assert.equal(highFreq.success, true);
    const leaves: number = highFreq.value.times.length - 1;
    assert.ok(leaves > 16, `expected > 16 leaves to exercise buffer growth, got ${leaves}`);
    assert.equal(splitReads, 4 * leaves + 1, `expected exact 4L+1=${4 * leaves + 1} reads, got ${splitReads}`);
    assert.equal(highFreq.value.coefficients.length, 4 * leaves);
  });

  test("fitTurning and fitCurve refine smooth spans shorter than shortest without false undecided, while stopping stalled jumps", (): void => {
    // A smooth quartic turning transient over a 0.00018 s span (< shortest = 0.001 s)
    // exceeds the cubic error bound at depth 0, then drops 8x per halving and converges
    // cleanly without raising a false `undecided` finding.
    const span: number = 0.00018;
    const smoothTurning = fitTurning(
      [0, span],
      (second) => {
        const s: number = second / span;
        const s2: number = s * s;
        return {
          success: true,
          value: {
            mass: 10,
            centre: { x: 0, y: 0, z: 0 },
            velocity: { x: 0, y: 0, z: 0 },
            turning: { x: 0.02 * s2 * s2, y: 0, z: 0 },
          },
        };
      },
      9.81,
      0.001,
      ({ reason }) => assert.fail(`unexpected turning finding on smooth short span: ${reason}`),
      0.001,
    );
    assert.ok(smoothTurning.success);
    assert.ok(smoothTurning.value.times.length > 2, "expected refinement below shortest on smooth span");

    // Same for fitCurve on a smooth quartic span shorter than shortest.
    const smoothCurve = fitCurve({
      kind: "scalar",
      seconds: [0, span],
      tolerance: 1e-4,
      shortest: 0.001,
      name: "Smooth short span",
      tell: ({ reason }) => assert.fail(`unexpected curve finding on smooth short span: ${reason}`),
      read: (second) => {
        const s: number = second / span;
        const s2: number = s * s;
        return {
          success: true,
          value: {
            values: Float64Array.of(0.05 * s2 * s2),
            rates: Float64Array.of((0.2 * s2 * s) / span),
          },
        };
      },
    });
    assert.ok(smoothCurve.success);
    assert.ok(smoothCurve.value.times.length > 2);

    // A genuine jump discontinuity on a short span (< shortest) stalls immediately at depth 1.
    let jumpReads: number = 0;
    const jumpFindings: number[] = [];
    const jumpedShort = fitTurning(
      [0, span],
      (second) => {
        ++jumpReads;
        const step: number = second < span / 2 ? 0 : 2;
        return {
          success: true,
          value: {
            mass: 10,
            centre: { x: 0, y: 0, z: 0 },
            velocity: { x: 0, y: 0, z: 0 },
            turning: { x: step, y: 0, z: 0 },
          },
        };
      },
      9.81,
      0.001,
      (finding) => jumpFindings.push(Number(finding.value)),
      0.001,
    );
    assert.ok(jumpedShort.success);
    assert.equal(jumpFindings.length, 1);
    assert.ok(jumpReads < 40, `expected bounded reads on short-span jump, got ${jumpReads}`);

    // A C^1 kink (continuous value + rate, discontinuous 2nd derivative) inside a larger span
    // drops raw miss 4x per halving (< STALL) but must stop within 3 halvings below `shortest`
    // rather than exploding into sub-microsecond knots.
    const kinkAt: number = 0.089903;
    const c1Turning = fitTurning(
      [0, 1],
      (second) => {
        const dt: number = second > kinkAt ? second - kinkAt : 0;
        return {
          success: true,
          value: {
            mass: 10,
            centre: { x: 0, y: 0, z: 0 },
            velocity: { x: 0, y: 0, z: 0 },
            turning: { x: 2500 * dt * dt, y: 0, z: 0 },
          },
        };
      },
      9.81,
      0.001,
      () => undefined,
      0.001,
    );
    assert.ok(c1Turning.success);
    let minSpan: number = Infinity;
    for (let i: number = 1; i < c1Turning.value.times.length; ++i)
      minSpan = Math.min(minSpan, c1Turning.value.times[i]! - c1Turning.value.times[i - 1]!);
    assert.ok(
      minSpan >= 0.0005,
      `expected C^1 kink to stop at shortest without sub-ms explosion, got ${(minSpan * 1e6).toFixed(3)} us`,
    );
    assert.ok(
      c1Turning.value.times.length < 30,
      `expected bounded knot count on C^1 kink, got ${c1Turning.value.times.length}`,
    );
  });

  test("fitTurning handles ULP-scale linear spans without bogus undecided findings or cross-boundary reads", (): void => {
    // Reproduces the exact 7-ULP span from Stance step (`[0.6970277652185105, 0.6970277652185113]`)
    // where binary64 rounding of `start + share * length` previously caused `throughFour` and
    // unrounded `u = share * length` to manufacture a ~614x rate-error finding on a linear curve.
    const t0: number = 0.6970277652185105;
    const t1: number = 0.6970277652185113;
    const ulpLinear = fitTurning(
      [t0, t1],
      (second, side) => {
        // Also place a genuine jump strictly AFTER t1 (on the right side of t1) to verify
        // sub-ULP rounding never reads past `end` with side="right".
        const past: boolean = second > t1 || (second === t1 && side === "right");
        assert.equal(past, false, `unexpected cross-boundary read at ${second} (${side})`);
        const dt: number = second - t0;
        return {
          success: true,
          value: {
            mass: 50,
            centre: { x: 0, y: 0, z: 0 },
            velocity: { x: 0, y: 0, z: 0 },
            turning: {
              x: -0.3274719538669982 - 327.6 * dt,
              y: -0.41649359707595984 - 107.6 * dt,
              z: 0.19356523340292503 - 375.9 * dt,
            },
          },
        };
      },
      9.81,
      0.001,
      ({ reason }) => assert.fail(`unexpected undecided on 7-ULP linear span: ${reason}`),
      0.001,
    );
    assert.ok(ulpLinear.success);
    assert.deepEqual(Array.from(ulpLinear.value.times), [t0, t1]);
    const initial = [-0.3274719538669982, -0.41649359707595984, 0.19356523340292503];
    const slopes = [-327.6, -107.6, -375.9];
    const { coefficients } = ulpLinear.value;
    assert.equal(coefficients.length, 12);
    for (const [axis, start] of initial.entries()) {
      assert.equal(coefficients[4 * axis], start);
      // Rounding the last value costs at most one unit in the last place before division.
      const allowance = Number.EPSILON * Math.abs(start) / (t1 - t0);
      assert.ok(Math.abs(coefficients[4 * axis + 1]! - slopes[axis]!) <= allowance);
      assert.equal(coefficients[4 * axis + 2], 0);
      assert.equal(coefficients[4 * axis + 3], 0);
    }
  });

  test("fitCurve defers off-grid periodic probes until standard looks pass and meets 0.5 deg / 0.5% local extent policy", (): void => {
    // Periodic high-frequency wave: deferring the Math.SQRT2/4 probe until 1/2, 1/4, 3/4 pass
    // saves exactly one discarded read per split node (5L + 1 total reads instead of 6L - 1).
    let periodicReads = 0;
    let periodicOffGridReads = 0;
    const periodic = fitCurve({
      kind: "scalar",
      seconds: [0, 1],
      tolerance: 1e-3,
      periodic: true,
      name: "Periodic wave",
      tell: ({ reason }) => assert.fail(reason),
      read: (t) => {
        ++periodicReads;
        const scaled = t * 1024;
        if (Math.abs(scaled - Math.round(scaled)) > 1e-9) ++periodicOffGridReads;
        const w = 6 * Math.PI;
        return {
          success: true,
          value: {
            values: Float64Array.of(AutoMovieGeometryMath.sin(w * t)),
            rates: Float64Array.of(w * AutoMovieGeometryMath.cos(w * t)),
          },
        };
      },
    });
    assert.equal(periodic.success, true);
    const leaves = periodic.value.times.length - 1;
    assert.ok(leaves >= 8, `expected >= 8 leaves, got ${leaves}`);
    assert.equal(
      periodicReads,
      5 * leaves + 1,
      `expected deferred periodic reads 5L+1=${5 * leaves + 1} (saving ${leaves - 1} split probes), got ${periodicReads}`,
    );
    // Demand ZERO off-grid reads on already rejected parents: only the accepted leaves evaluate OFF_GRID_SHARE.
    assert.equal(
      periodicOffGridReads,
      leaves,
      `expected exactly ${leaves} leaf-only off-grid reads (zero on split parents), got ${periodicOffGridReads}`,
    );

    // Positive control: sin^2(4*pi*t) has ZERO values AND ZERO slopes at 0, 1/4, 1/2, 3/4, 1,
    // so the endpoint Hermite is identically 0 and passes every standard look. Only the deferred
    // Math.SQRT2/4 off-grid probe catches it; the periodic=false control must accept the flat zero cubic.
    const sin2Read = (t: number) => {
      const s = AutoMovieGeometryMath.sin(4 * Math.PI * t);
      return {
        success: true as const,
        value: {
          values: Float64Array.of(s * s),
          rates: Float64Array.of(4 * Math.PI * AutoMovieGeometryMath.sin(8 * Math.PI * t)),
        },
      };
    };
    const resonantTimes: number[] = [];
    const resonant = fitCurve({
      kind: "scalar",
      seconds: [0, 1],
      tolerance: 0.005,
      periodic: true,
      name: "Resonant sin^2 periodic wave",
      tell: ({ reason }) => assert.fail(reason),
      read: (t) => {
        resonantTimes.push(t);
        return sin2Read(t);
      },
    });
    assert.equal(resonant.success, true);
    const firstOffGrid = resonantTimes.find((t) => {
      const scaled = t * 1024;
      return Math.abs(scaled - Math.round(scaled)) > 1e-9;
    });
    assert.ok(
      firstOffGrid !== undefined && Math.abs(firstOffGrid - Math.SQRT2 / 4) <= 1e-12,
      `expected first off-grid read at SQRT2/4, got ${firstOffGrid}`,
    );
    assert.ok(resonant.value.times.length > 2, "deferred off-grid probe must split sin^2(4*pi*t)");
    const resonantOut = new Float64Array(1);
    for (let i = 0; i <= 129; ++i) {
      const t = i / 129;
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(resonant.value, t, "right", resonantOut);
      const s = AutoMovieGeometryMath.sin(4 * Math.PI * t);
      assert.ok(Math.abs(resonantOut[0]! - s * s) <= 0.005, `sin^2 err at ${t}`);
    }
    const noPeriodicTimes: number[] = [];
    const noPeriodic = fitCurve({
      kind: "scalar",
      seconds: [0, 1],
      tolerance: 0.005,
      periodic: false,
      name: "Non-periodic sin^2 control",
      tell: ({ reason }) => assert.fail(reason),
      read: (t) => {
        noPeriodicTimes.push(t);
        return sin2Read(t);
      },
    });
    assert.equal(noPeriodic.success, true);
    assert.equal(noPeriodic.value.times.length, 2, "without periodic, zero-slope sin^2 accepts flat cubic");
    assert.ok(
      noPeriodicTimes.every((t) => Math.abs(t * 4 - Math.round(t * 4)) <= 1e-12),
      "non-periodic control must perform zero off-grid reads",
    );

    // Local-extent 0.5% position approximation policy experiment passing the ACTUAL 0.5% budget (no /sqrt(3)):
    // Local circular arc of characteristic radius E = 2.0 m offset by (+500, -300, +1000) from world origin.
    const extent = 2.0;
    const offset = [500, -300, 1000] as const;
    const fitArc = (posTol: number) => {
      let reads = 0;
      const curve = fitCurve({
        kind: "place",
        seconds: [0, 1],
        tolerance: posTol,
        name: "Local arc",
        tell: ({ reason }) => assert.fail(reason),
        read: (t) => {
          ++reads;
          const a = 2 * Math.PI * t;
          const c = AutoMovieGeometryMath.cos(a);
          const s = AutoMovieGeometryMath.sin(a);
          return {
            success: true,
            value: {
              values: Float64Array.of(offset[0] + extent * c, offset[1] + extent * s, offset[2]),
              rates: Float64Array.of(-2 * Math.PI * extent * s, 2 * Math.PI * extent * c, 0),
            },
          };
        },
      });
      assert.equal(curve.success, true);
      const out = new Float64Array(3);
      let maxErr = 0;
      let withinPolicy = true;
      for (let i = 0; i <= 257; ++i) {
        const t = i / 257;
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve.value, t, "right", out);
        const a = 2 * Math.PI * t;
        const candPos = { x: out[0]!, y: out[1]!, z: out[2]! };
        const exactPos = {
          x: offset[0] + extent * AutoMovieGeometryMath.cos(a),
          y: offset[1] + extent * AutoMovieGeometryMath.sin(a),
          z: offset[2],
        };
        const err = AutoMovieGeometryTolerance.positionError(candPos, exactPos);
        if (err > maxErr) maxErr = err;
        if (!AutoMovieGeometryTolerance.withinPosition(candPos, exactPos, extent))
          withinPolicy = false;
      }
      return { pieces: curve.value.times.length - 1, reads, maxErr, withinPolicy };
    };

    // 0.5% of local extent E = 2.0 m is 0.01 m passed directly as Euclidean tolerance.
    const policyArc = fitArc(AutoMovieGeometryTolerance.positionTolerance(extent));
    const strictArc = fitArc(0.001);
    assert.equal(policyArc.withinPolicy, true, `policy err ${policyArc.maxErr}`);
    assert.ok(policyArc.maxErr > 0, `expected nonzero approx err`);
    assert.ok(strictArc.maxErr <= 0.001, `strict err ${strictArc.maxErr}`);
    assert.ok(
      policyArc.reads < strictArc.reads && policyArc.pieces < strictArc.pieces,
      `expected policy fit (${policyArc.reads} reads, ${policyArc.pieces} pieces) < strict (${strictArc.reads}, ${strictArc.pieces})`,
    );

    // Direct fitCurve reader warning preservation on both success and partial failure:
    const makeWarn = (reason: string) =>
      stagingFinding({
        kind: "undecided",
        severity: "warning",
        segments: [],
        value: null,
        expected: reason,
        reason,
        fix: reason,
      });
    const okWarn = fitCurve({
      kind: "scalar",
      seconds: [0, 1],
      tolerance: 0.1,
      name: "Warning curve",
      tell: () => assert.fail("unexpected tell"),
      read: (t, side) => ({
        success: true,
        value: { values: Float64Array.of(t), rates: Float64Array.of(1) },
        warnings: [makeWarn(`${side}@${t}`)],
      }),
    });
    assert.equal(okWarn.success, true);
    assert.deepEqual(
      okWarn.warnings?.map(({ reason }) => reason),
      ["right@0", "left@1", "right@0.5", "right@0.25", "right@0.75"],
    );
    const failWarn = fitCurve({
      kind: "scalar",
      seconds: [0, 1],
      tolerance: 0.1,
      name: "Failing warning curve",
      tell: () => assert.fail("unexpected tell"),
      read: (t, side) =>
        t === 0.25
          ? {
              success: false,
              value: null,
              errors: [
                stagingFinding({
                  kind: "missing",
                  severity: "error",
                  segments: [],
                  value: null,
                  expected: "e",
                  reason: "fail@0.25",
                  fix: "e",
                }),
              ],
              warnings: [makeWarn("warn-fail@0.25")],
            }
          : {
              success: true,
              value: { values: Float64Array.of(t), rates: Float64Array.of(1) },
              warnings: [makeWarn(`${side}@${t}`)],
            },
    });
    assert.equal(failWarn.success, false);
    assert.deepEqual(failWarn.errors.map(({ reason }) => reason), ["fail@0.25"]);
    assert.deepEqual(
      failWarn.warnings?.map(({ reason }) => reason),
      ["right@0", "left@1", "right@0.5", "warn-fail@0.25"],
    );

    // Attitude chord-sag control: a 22 deg eased rotation over [0.2, 2] at fineTolerance (1/16 deg)
    // must keep the polynomial quaternion near the unit sphere (| ||q|| - 1 | <= fineHalfRad) and
    // within the requested half-angle tolerance so chord sag never distorts downstream raised frames.
    const deg22 = (22 * Math.PI) / 180;
    const fineHalfRad = ((1 / 16) * Math.PI) / 360;
    const easedAttitude = fitCurve({
      kind: "attitude",
      seconds: [0.2, 2],
      tolerance: fineHalfRad,
      shortest: 0.001,
      name: "Eased 22 deg attitude",
      tell: ({ reason }) => assert.fail(reason),
      read: (t) => {
        const u = t / 2;
        const w = u * u * (3 - 2 * u);
        const dw = 3 * u * (1 - u);
        const half = 0.5 * deg22 * w;
        const dhalf = 0.5 * deg22 * dw;
        const s = AutoMovieGeometryMath.sin(half);
        const c = AutoMovieGeometryMath.cos(half);
        return {
          success: true,
          value: {
            values: Float64Array.of(s, 0, 0, c),
            rates: Float64Array.of(c * dhalf, 0, 0, -s * dhalf),
          },
        };
      },
    });
    assert.equal(easedAttitude.success, true);
    assert.ok(easedAttitude.value.times.length > 2, "must subdivide 22 deg span to bound quaternion chord sag");
    const qAt1 = new Float64Array(4);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(easedAttitude.value, 1, "right", qAt1);
    const qLen = Math.hypot(qAt1[0]!, qAt1[1]!, qAt1[2]!, qAt1[3]!);
    const expectedX = AutoMovieGeometryMath.sin(0.25 * deg22);
    const expectedW = AutoMovieGeometryMath.cos(0.25 * deg22);
    const chordErr = Math.hypot(qAt1[0]! - expectedX, qAt1[1]!, qAt1[2]!, qAt1[3]! - expectedW);
    assert.ok(
      Math.abs(qLen - 1) <= fineHalfRad && chordErr <= fineHalfRad,
      `expected unit-sphere chord error <= ${fineHalfRad}, got |qLen-1|=${Math.abs(qLen - 1)} chord=${chordErr}`,
    );
    const actualX = qAt1[0]! / qLen;
    assert.ok(
      Math.abs(actualX - expectedX) <= 1e-5,
      `expected rotation.x within 1e-5, got |${actualX} - ${expectedX}| = ${Math.abs(actualX - expectedX)}`,
    );
  });
});
