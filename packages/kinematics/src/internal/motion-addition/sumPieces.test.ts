import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { coverTime } from "../curve-writing/coverTime";
import { MOST_PIECES } from "../path-playing/MOST_PIECES";
import { drawRig } from "../test/drawRig";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { layAdditions } from "../test/layAdditions";
import { constantPieces } from "./constantPieces";
import { spanPieces } from "./spanPieces";
import { sumPieces } from "./sumPieces";
import { unrollPieces } from "./unrollPieces";
import { writeWave } from "./writeWave";

describe("sumPieces with repeated curves", (): void => {
  test.each([16, 32])("aligned periods of two and three seconds write only one joint period over %i repeats", (count) => {
    let reads = 0;
    const wave = (period: number, passes: number): IAutoMovieStagedCurve => ({
      kind: "scalar", width: 1, times: Float64Array.of(-1, -1 + period / 2, -1 + period),
      coefficients: Float64Array.of(-0, period, 0, 0, period * period / 2, -period, 0, 0),
      repeats: { count: passes, rise: new Proxy(Float64Array.of(0), {
        get(target, key) { if (key === "0") ++reads; return Reflect.get(target, key, target); },
      }) },
    });
    const a = wave(2, count * 3);
    const b = wave(3, count * 2);
    const stated = [-1, 0.123456, 6 * count - 1];
    const compact = sumPieces([a, b], stated);
    assert.equal(compact.repeats?.count, count);
    assert.ok(reads <= 12, String(reads));
    const expanded = sumPieces([unrollPieces(a), unrollPieces(b)], stated);
    assert.deepEqual(unrollPieces(compact), expanded);
    const read = (curve: IAutoMovieStagedCurve, second: number, side: "left" | "right") => {
      const value = new Float64Array(1);
      const rate = new Float64Array(1);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, value, rate);
      return [value[0], rate[0]];
    };
    for (const second of expanded.times)
      for (const side of ["left", "right"] as const)
        assert.deepEqual(read(compact, second, side), read(expanded, second, side));
    for (const other of [
      wave(3, count * 2 - 1),
      wave(3 - Number.EPSILON * 2, count * 2),
      { ...b, repeats: { count: count * 2, rise: Float64Array.of(1) } },
      { ...b, terminal: Float64Array.of(2) },
    ]) {
      const actual = sumPieces([a, other], stated);
      assert.equal(actual.repeats, undefined);
      assert.deepEqual(actual, sumPieces([unrollPieces(a), unrollPieces(other)], stated));
    }
  });

  test("only the requested passes and their neighbours are expanded", () => {
    for (const count of [8192, 16384]) {
      const plain: IAutoMovieStagedCurve = {
        kind: "scalar", width: 1, times: Float64Array.of(0, 1),
        coefficients: Float64Array.of(3, 2, 0, 0), repeats: { count, rise: Float64Array.of(2) },
      };
      const whole = unrollPieces(plain);
      for (const start of [-1, 0, count / 2 - 0.5, count - 0.5, count + 1]) {
        let visited = 0;
        const repeated = { ...plain, repeats: { count, rise: new Proxy(Float64Array.of(2), {
          get(target, key) { if (key === "0") ++visited; return Reflect.get(target, key, target); },
        }) } };
        const end = start + 1;
        assert.deepEqual(spanPieces(repeated, start, end), spanPieces(whole, start, end));
        assert.ok(visited <= 4);
        visited = 0;
        assert.deepEqual(coverTime(repeated, { start, end }), coverTime(whole, { start, end }));
        assert.ok(visited <= 4);
      }
      assert.equal(spanPieces(plain, 0, count), plain);
    }
  });

  const readAt = (curve: IAutoMovieStagedCurve, second: number): number => {
    const out: Float64Array = new Float64Array(1);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "right", out);
    return out[0]!;
  };

  test("preserves repeats and later cycles for a zero-delay un-ramped wave on a zero or constant track", (): void => {
    const period: number = 0.0625;
    const end: number = 10;
    const amplitude: number = 10;
    const periods: IAutoMovieStagedCurve = constantPieces(period, 0, end);
    const wave = writeWave([{ amplitude, phase: 0 }], periods, 1e-4);
    assert.ok(typeof wave === "object" && "times" in wave);
    assert.ok(wave.repeats !== undefined && wave.repeats.count === 160);

    const onZero: IAutoMovieStagedCurve = sumPieces([constantPieces(0, 0, end), wave], [0, end]);
    assert.ok(onZero.repeats !== undefined && onZero.repeats.count === 160);
    const onOffset: IAutoMovieStagedCurve = sumPieces([constantPieces(3.5, 0, end), wave], [0, end]);
    assert.ok(onOffset.repeats !== undefined && onOffset.repeats.count === 160);

    for (const [second, sign] of [
      [0.015625, 1],
      [0.078125, 1],
      [5.015625, 1],
      [9.953125, 1],
      [9.984375, -1],
    ] as const) {
      const expected: number = amplitude * sign;
      assert.ok(Math.abs(readAt(onZero, second) - expected) <= 2e-4, `zero track at ${second} s`);
      assert.ok(Math.abs(readAt(onOffset, second) - (3.5 + expected)) <= 2e-4, `offset track at ${second} s`);
    }

    // `-0` coefficients normalize to `+0` when summed with `constantPieces(0)`.
    const negZeroRepeated: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(-0, -0, -0, -0),
      repeats: { count: 4, rise: Float64Array.of(-0) },
    };
    const normalized: IAutoMovieStagedCurve = sumPieces([constantPieces(0, 0, 4), negZeroRepeated], [0, 4]);
    assert.ok(normalized.repeats !== undefined);
    for (let i: number = 0; i < normalized.coefficients.length; ++i)
      assert.ok(Object.is(normalized.coefficients[i], 0));
    assert.ok(Object.is(normalized.repeats.rise[0], 0));
  });

  test("unrolls repeated waves when added to a wider span or non-constant track", (): void => {
    const period: number = 0.0625;
    const subEnd: number = 10;
    const fullEnd: number = 12;
    const wave = writeWave([{ amplitude: 4, phase: 0 }], constantPieces(period, 0, subEnd), 1e-4);
    assert.ok(typeof wave === "object" && "times" in wave && wave.repeats !== undefined);

    const wider: IAutoMovieStagedCurve = sumPieces([constantPieces(0, 0, fullEnd), wave], [0, subEnd, fullEnd]);
    assert.equal(wider.repeats, undefined);
    for (const second of [0.015625, 4.953125, 9.953125]) {
      const expected: number = 4;
      assert.ok(Math.abs(readAt(wider, second) - expected) <= 2e-4, `wider at ${second} s`);
    }
    assert.equal(readAt(wider, 11), 0);
  });

  test("addLaws preserves all cycles for a long zero-delay un-ramped wave on coordinate and frame targets", (): void => {
    const period: number = 0.03125;
    const end: number = 20;
    const amplitude: number = 5;
    const { answer, curveOf } = layAdditions({
      rig: drawRig([-1, 0]),
      end,
      additions: [
        {
          type: "addition",
          id: "hum",
          during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
          ramp: 0,
          law: { type: "wave", period, sines: [{ amplitude, phase: 0 }] },
          on: [
            { type: "coordinate", coordinate: { body: "drawn", of: "j1", axis: "turn" }, factor: 1, delay: 0 },
            { type: "frame", frame: { type: "world" }, in: { type: "world" }, move: { x: 0, y: 0.01, z: 0 } },
          ],
        },
      ],
    });
    assert.equal(answer.success, true);
    const coordCurve: IAutoMovieStagedCurve = curveOf(0);
    assert.ok(coordCurve.repeats !== undefined && coordCurve.repeats.count === 640);
    const frameMove: IAutoMovieStagedCurve = answer.value!.frames[0]!.move;
    assert.ok(frameMove.repeats !== undefined && frameMove.repeats.count === 640);
    for (const second of [0.0078125, 10.0078125, 19.9765625]) {
      const expected: number = amplitude;
      assert.ok(Math.abs(evaluateStagedCurve(coordCurve, second)[0]! - expected) <= 2e-3, `coord at ${second} s`);
      assert.ok(Math.abs(evaluateStagedCurve(frameMove, second)[1]! - 0.01 * expected) <= 2e-4, `frame at ${second} s`);
    }
  });

  test("requires exact end equality in sumPieces/spanPieces and avoids false interior-jump warnings on 0.1 x 3 over 0.3", (): void => {
    const rep01x3: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 0.1),
      coefficients: Float64Array.of(0, 0, 0, 0),
      repeats: { count: 3, rise: Float64Array.of(0) },
    };
    const spanned: IAutoMovieStagedCurve = spanPieces(rep01x3, 0, 0.3);
    assert.equal(spanned.repeats, undefined);
    assert.equal(spanned.times[spanned.times.length - 1], 0.3);

    const summed: IAutoMovieStagedCurve = sumPieces([constantPieces(0, 0, 0.3), rep01x3], [0, 0.3]);
    assert.equal(summed.repeats, undefined);

    const { answer } = layAdditions({
      rig: drawRig([-1, 0]),
      end: 0.3,
      below: { 0: rep01x3 },
      additions: [
        {
          type: "addition",
          id: "step",
          during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
          ramp: 0,
          law: { type: "wave", period: 0.2, sines: [{ amplitude: 0.2, phase: 0.25 }] },
          on: [{ type: "coordinate", coordinate: { body: "drawn", of: "j1", axis: "turn" }, factor: 1, delay: 0 }],
        },
      ],
    });
    assert.equal(answer.success, true);
    assert.equal(
      (answer.warnings ?? []).filter((one) => one.reason.includes("Without a ramp")).length,
      0,
    );
  });

  test("unrollPieces aligns pass boundaries to locateCurvePiece without 1-ULP shift at 0.6 vs 0.6000000000000001", (): void => {
    const rising: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 0.1),
      coefficients: Float64Array.of(0, 0, 0, 0),
      repeats: { count: 8, rise: Float64Array.of(1) },
    };
    const varying: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 0.8),
      coefficients: Float64Array.of(0, 1, 0, 0),
    };
    const unrolled: IAutoMovieStagedCurve = unrollPieces(rising);
    const summed: IAutoMovieStagedCurve = sumPieces([rising, varying], [0, 0.8]);
    assert.equal(summed.repeats, undefined);
    const readSide = (curve: IAutoMovieStagedCurve, t: number, side: "left" | "right"): number => {
      const out: Float64Array = new Float64Array(1);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, t, side, out);
      return out[0]!;
    };
    for (const t of [0.6, 0.6000000000000001]) {
      for (const side of ["left", "right"] as const) {
        assert.equal(readSide(unrolled, t, side), readSide(rising, t, side), `unrollPieces mismatch at ${t} (${side})`);
        assert.ok(
          Math.abs(readSide(summed, t, side) - (readSide(rising, t, side) + t)) <= 1e-12,
          `sumPieces mismatch at ${t} (${side})`,
        );
      }
    }
  });

  test("writeWave and sumPieces stay O(1) in cycle count at 8192 and 16384 cycles and refuse above MOST_PIECES", (): void => {
    const period: number = 1 / 16;
    const tol: number = 1e-4;
    const build = (cycles: number): IAutoMovieStagedCurve => {
      const result = writeWave([{ amplitude: 1, phase: 0 }], constantPieces(period, 0, cycles * period), tol);
      assert.ok(typeof result === "object" && "times" in result);
      return result;
    };
    const a: IAutoMovieStagedCurve = build(8192);
    const b: IAutoMovieStagedCurve = build(16384);
    assert.ok(a.times.length <= 16, `expected compact repeated cycle curve, got ${a.times.length} knots`);
    assert.equal(a.repeats?.count, 8192);
    assert.equal(b.repeats?.count, 16384);
    assert.equal(a.repeats?.rise[0], 0);
    assert.equal(a.times.length, b.times.length);
    assert.equal(a.coefficients.length, b.coefficients.length);
    assert.equal(a.times.buffer.byteLength, a.times.byteLength);
    assert.equal(a.coefficients.buffer.byteLength, a.coefficients.byteLength);

    const summed: IAutoMovieStagedCurve = sumPieces(
      [constantPieces(2, 0, 16384 * period), b],
      [0, 16384 * period],
    );
    assert.equal(summed.repeats?.count, 16384);
    assert.equal(summed.times.length, b.times.length);
    const farSecond: number = 16383 * period + period / 4;
    assert.ok(Math.abs(readAt(summed, farSecond) - 3) <= 2e-4);

    // Over MOST_PIECES budget refuses cleanly with a numeric count without allocating a giant curve.
    const over = writeWave([{ amplitude: 1, phase: 0 }], constantPieces(period, 0, 100000 * period), tol);
    assert.equal(typeof over, "number");
    assert.ok((over as number) > MOST_PIECES);
  });
});
