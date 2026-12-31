import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ICurveKnot } from "./ICurveKnot";
import type { IFitProof } from "./IFitProof";
import { fitCurve } from "./fitCurve";
import { readKnot } from "./readKnot";

/** A number that changes over time, with its first rate. */
type Law = (second: number) => readonly [value: number, rate: number];

describe("A movement written as cubics", (): void => {
  const TURN: number = 8 * Math.PI;
  // It is at rest at 0 at every quarter of a second, and at 1 between them.
  const waves: Law = (second) => [(1 - Math.cos(TURN * second)) / 2, (TURN * Math.sin(TURN * second)) / 2];
  const power: Law = (second) => [second ** 4, 4 * second ** 3];

  /** Fit a law, count its readings and gather what is told. */
  function fit(law: Law, tolerance: number, proof?: Omit<IFitProof, "open">, seconds: readonly number[] = [0, 1], shortest: number = 1e-3) {
    let reads: number = 0;
    const open: [number, number][] = [];
    const curve: IAutoMovieStagedCurve | string = fitCurve("scalar", (second): ICurveKnot => {
      ++reads;
      const [value, rate] = law(second);
      return { second, value: [value], rate: [rate] };
    }, seconds, tolerance, shortest, false, proof && { ...proof, open: (start, end) => open.push([start, end]) });
    assert.ok(typeof curve !== "string", JSON.stringify(curve));
    return { curve, reads, open, pieces: curve.times.length - 1 };
  }
  /** Greatest miss at 4,096 seconds, of which just a few are read by the fit. */
  const missOf = (curve: IAutoMovieStagedCurve, law: Law): number =>
    Math.max(...Array.from({ length: 4096 }, (_, index) => {
      const second: number = (index + 0.5) / 4096;
      return Math.abs(readKnot(curve, second, "right").value[0]! - law(second)[0]);
    }));

  test("what happens between the places that are read is found with a proof and missed without one", (): void => {
    const plain = fit(waves, 0.04);
    assert.equal(plain.pieces, 1);
    assert.ok(missOf(plain.curve, waves) > 0.9);

    const proved = fit(waves, 0.04, { rates: () => Float64Array.from([0, 1, 2, 3, 4], (order) => (order === 0 ? 1 : TURN ** order / 2)) });
    assert.ok(missOf(proved.curve, waves) <= 0.02);
    assert.deepEqual(proved.open, []);
    // Halving reads the middle from its left and both quarters, and at most one more place refutes a piece.
    assert.ok(proved.pieces <= 8 && proved.reads <= 2 + 6 * proved.pieces, `${proved.reads} readings for ${proved.pieces} pieces`);
  });

  test("a piece that the fourth rate covers is read at its ends alone", (): void => {
    // The cubic misses the fourth power by 1/16 in the middle, which is `24 / 384`.
    const { curve, reads, pieces, open } = fit(power, 0.13, { rates: () => Float64Array.of(1, 4, 12, 24, 24) });
    assert.deepEqual([pieces, reads, open], [1, 2, []]);
    const miss: number = missOf(curve, power);
    assert.ok(miss > 0.062 && miss <= 0.065);
  });

  test("a movement without a bound is told once over all of its time", (): void => {
    const line: Law = (second) => [second, 1];
    const { pieces, open } = fit(line, 0.01, { rates: () => null }, [0, 0.25, 0.5, 1]);
    assert.deepEqual([pieces, open], [3, [[0, 1]]]);
  });

  test("a bound that begins late proves all that follows it, and just the piece before it is told", (): void => {
    const known: Float64Array = Float64Array.from([0, 1, 2, 3, 4], (order) => (order === 0 ? 1 : TURN ** order / 2));
    const { curve, open } = fit(waves, 0.04, { rates: (start) => (start < 0.1 ? null : known) });
    assert.ok(missOf(curve, waves) <= 0.02);
    assert.deepEqual(open, [[0, 0.125]]);
  });

  test("where the proof bounds a piece itself only the ends of pieces are read", (): void => {
    const lengthOf = ({ times }: IAutoMovieStagedCurve): number => times[1]! - times[0]!;
    const { curve, reads, pieces, open } = fit(power, 0.008, {
      miss: (piece) => (24 * lengthOf(piece) ** 4) / 384,
      rates: () => assert.fail("No rate is asked."),
    });
    assert.deepEqual([pieces, reads, open], [2, 4, []]);
    assert.ok(missOf(curve, power) <= 0.004);
  });

  test("a piece of the shortest length that no bound covers is compared at single seconds and told", (): void => {
    const { reads, open } = fit(power, 0.2, { miss: () => Infinity, rates: () => null }, [0, 1], 1);
    assert.deepEqual([reads, open], [5, [[0, 1]]]);
  });
});
