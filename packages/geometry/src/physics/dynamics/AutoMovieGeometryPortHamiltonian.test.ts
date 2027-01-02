import type { AutoMovieVector2Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryPortHamiltonian } from "./AutoMovieGeometryPortHamiltonian";

describe("AutoMovieGeometryPortHamiltonian", (): void => {
  test("balances stored power in a series circuit with and without a voltage source", (): void => {
    // Charge 3 C on 0.5 F gives 6 V. Flux linkage 4 Wb in 2 H gives 2 A.
    const gradient: AutoMovieVector2Tuple = [6, 2];
    const ideal: AutoMovieGeometryPortHamiltonian.IResult =
      AutoMovieGeometryPortHamiltonian.canonical(gradient, 0, 0);
    assert.ok(ideal.success);
    assert.deepEqual(ideal.value, Float64Array.of(2, -6));
    assert.equal(6 * ideal.value[0]! + 2 * ideal.value[1]!, 0);

    // A 3 ohm resistor dissipates 12 W. A 9 V source supplies 18 W.
    for (const [volts, power] of [[0, -12], [9, 6]] as const) {
      const pair: AutoMovieGeometryPortHamiltonian.IResult =
        AutoMovieGeometryPortHamiltonian.canonical(gradient, 3, volts);
      const dense: AutoMovieGeometryPortHamiltonian.IResult =
        AutoMovieGeometryPortHamiltonian.rate(gradient, [0, 1, -1, 0], [0, 0, 0, 3], [0, volts]);
      assert.ok(pair.success);
      assert.equal(pair.value[0], 2);
      assert.equal(6 * pair.value[0]! + 2 * pair.value[1]!, power);
      assert.deepEqual(dense, pair);
    }
    assert.deepEqual(gradient, [6, 2]);
    assert.deepEqual(ideal.value, Float64Array.of(2, -6));
  });

  test("couples three states through a shared dissipative port and rereads edited input", (): void => {
    const input: Float64Array = Float64Array.of(1, 0, 2);
    function read(): Float64Array {
      const result: AutoMovieGeometryPortHamiltonian.IResult = AutoMovieGeometryPortHamiltonian.rate(
        [2, -1, 3],
        [0, 2, 0, -2, 0, 1, 0, -1, 0],
        [1, 1, 0, 1, 1, 0, 0, 0, 0],
        input,
      );
      assert.ok(result.success);
      return result.value;
    }
    // The two inputs supply 8 W. The shared port dissipates (2 - 1) squared.
    const first: Float64Array = read();
    assert.deepEqual(first, Float64Array.of(-2, -2, 3));
    assert.equal(2 * first[0]! - first[1]! + 3 * first[2]!, 7);
    input[2] = 0;
    assert.deepEqual(read(), Float64Array.of(-2, -2, 1));
    input[2] = 2;
    assert.deepEqual(read(), first);
    assert.equal(first[2], 3);
  });

  test("reports all dimension mismatches before reading any gradient entry", (): void => {
    const gradient: ArrayLike<number> = {
      length: 2,
      get 0(): number {
        return assert.fail("unexpected evaluation");
      },
    };
    const result: AutoMovieGeometryPortHamiltonian.IResult =
      AutoMovieGeometryPortHamiltonian.rate(gradient, [], [1], [0]);
    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.deepEqual(result.errors.map(({ path, value }) => [path, value]), [
      ["interconnection", 0], ["dissipation", 1], ["input", 1],
    ]);
  });

  test("refuses negative drag and locates arithmetic overflow before cancellation", (): void => {
    const large: number = Number.MAX_VALUE;
    const refused: AutoMovieGeometryPortHamiltonian.IResult =
      AutoMovieGeometryPortHamiltonian.canonical([1, 0], -1, 0);
    assert.ok(!refused.success);
    assert.equal(refused.errors[0]!.path, "damping");
    for (const [row, result] of [
      [1, AutoMovieGeometryPortHamiltonian.canonical([0, 2], large, 0)],
      [1, AutoMovieGeometryPortHamiltonian.rate([0, 0], [0, large, -large, 0], [large, large, large, large], [0, 0])],
      [1, AutoMovieGeometryPortHamiltonian.rate([2, 2], [0, 0, 0, 0], [0, 0, 0, large], [0, 0])],
      [0, AutoMovieGeometryPortHamiltonian.rate([1], [0], [large], [-large])],
    ] as const) {
      assert.ok(!result.success);
      assert.equal(result.value, null);
      assert.equal(result.errors[0]!.path, `rate[${row}]`);
    }
  });
});
