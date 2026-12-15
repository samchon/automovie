import type { IAutoMovieHumanConicLoft } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanConicLoftEased } from "./humanConicLoftEased";

/** Independent reference evaluation of an eased roll at one station. */
function referenceEased(
  roll: IAutoMovieHumanConicLoft.IRoll,
  station: number,
): [number, number, number] {
  const knots: readonly number[] = roll.knots;
  const values: readonly number[] = roll.values;
  const eases: readonly number[] = roll.eases!;
  if (station <= knots[0]!) return [values[0]!, 0, 0];
  if (station >= knots.at(-1)!) return [values.at(-1)!, 0, 0];
  let i: number = 0;
  while (station > knots[i + 1]!) ++i;
  const from: number = values[i]!;
  const to: number = values[i + 1]!;
  if (from === to) return [from, 0, 0];
  const length: number = knots[i + 1]! - knots[i]!;
  const a: number = eases[i]!;
  const b: number = eases[i + 1]!;
  const m: number = (to - from) / (length - (a + b) / 2);
  const x: number = station - knots[i]!;
  function step(t: number): number {
    return t * t * t * (10 + t * (-15 + 6 * t));
  }
  function lift(t: number): number {
    return t * t * t * t * (2.5 + t * (-3 + t));
  }
  function rate(t: number): number {
    return 30 * t * t * (1 - t) * (1 - t);
  }
  if (x < a)
    return [from + m * a * lift(x / a), m * step(x / a), (m * rate(x / a)) / a];
  if (x <= length - b) return [from + m * (x - a / 2), m, 0];
  const t: number = (length - x) / b;
  return [to - m * b * lift(t), m * step(t), (-m * rate(t)) / b];
}

describe("humanConicLoftEased", (): void => {
  test("matches analytic eased-roll derivatives across clamped, flat, ease-in, linear, and ease-out regions", (): void => {
    const roll: IAutoMovieHumanConicLoft.IRoll = {
      knots: [0, 20, 60, 110, 180],
      values: [0, 0.35, 0.35, -0.25, 0.45],
      eases: [4, 6, 5, 10, 12],
    };
    const read: (station: number) => [number, number, number] =
      humanConicLoftEased(roll);
    const probes: readonly number[] = [
      -10, 0, 1.5, 4, 10, 16, 19.25, 20, 40, 60, 62.5, 80, 105, 110, 115, 145,
      174, 180, 210,
    ];
    for (const s of probes) {
      const actual: [number, number, number] = read(s);
      const expected: [number, number, number] = referenceEased(roll, s);
      for (let d: number = 0; d < 3; ++d) {
        assert.ok(
          Math.abs(actual[d]! - expected[d]!) <= 1e-15,
          `station ${s} order ${d}: ${actual[d]} vs ${expected[d]}`,
        );
      }
    }
  });

  test("precomputes all span tables once so repeated closure calls read roll inputs zero times and isolate post-prepare mutations", (): void => {
    const rawKnots: number[] = Array.from(
      { length: 32 },
      (_: unknown, i: number): number => i * 10,
    );
    const rawValues: number[] = rawKnots.map(
      (s: number, i: number): number => (i % 3 === 0 ? 0.2 : 0.2 + 0.004 * s),
    );
    const rawEases: number[] = rawKnots.map((): number => 2);

    let knotReads: number = 0;
    let valueReads: number = 0;
    let easeReads: number = 0;
    let rollPropReads: number = 0;

    function trackArray(arr: number[], onRead: () => void): number[] {
      return new Proxy(arr, {
        get(target: number[], prop: string | symbol): unknown {
          if (typeof prop === "string" && /^\d+$/.test(prop)) onRead();
          return Reflect.get(target, prop);
        },
      });
    }

    const trackedRoll: IAutoMovieHumanConicLoft.IRoll = new Proxy(
      {
        knots: trackArray(rawKnots, (): void => {
          ++knotReads;
        }),
        values: trackArray(rawValues, (): void => {
          ++valueReads;
        }),
        eases: trackArray(rawEases, (): void => {
          ++easeReads;
        }),
      },
      {
        get(
          target: IAutoMovieHumanConicLoft.IRoll,
          prop: string | symbol,
        ): unknown {
          ++rollPropReads;
          return Reflect.get(target, prop);
        },
      },
    );

    const read: (station: number) => [number, number, number] =
      humanConicLoftEased(trackedRoll);
    assert.strictEqual(knotReads, rawKnots.length);
    assert.strictEqual(valueReads, rawValues.length);
    assert.strictEqual(easeReads, rawEases.length);

    // Zero outer input reads across forward, reversed, and interleaved calls.
    // Blind-spot note (work-count-tests.md): because `humanConicLoftEased`
    // snapshots `roll` into internal `Float64Array` tables during prepare,
    // these outer Proxy counters prove snapshot isolation and zero outer
    // re-reads, not internal binary-search step counts over the snapshot.
    knotReads = 0;
    valueReads = 0;
    easeReads = 0;
    rollPropReads = 0;
    const beforeMutation: [number, number, number] = read(145.5);
    for (let i: number = 0; i < 50; ++i) read(i * 6.2);
    for (let i: number = 49; i >= 0; --i) read(i * 6.2 + 1.3);
    assert.strictEqual(
      knotReads,
      0,
      "returned closure must not re-read roll.knots",
    );
    assert.strictEqual(
      valueReads,
      0,
      "returned closure must not re-read roll.values",
    );
    assert.strictEqual(
      easeReads,
      0,
      "returned closure must not re-read roll.eases",
    );
    assert.strictEqual(
      rollPropReads,
      0,
      "returned closure must not re-read roll properties",
    );

    // Post-prepare mutation isolation: mutating input arrays after prepare must
    // not alter the returned closure's outputs.
    rawValues[14] = 999;
    rawValues[15] = -999;
    rawEases[14] = 0;
    rawKnots[14] = 141;
    const afterMutation: [number, number, number] = read(145.5);
    assert.deepStrictEqual(afterMutation, beforeMutation);
  });
});
