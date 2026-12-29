import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsNumberWriting } from "./AutoMovieKinematicsNumberWriting";

describe("A number over time as a curve", (): void => {
  const write = (
    scalar: AutoMovieKinematicsNumberWriting.IProps["scalar"], seconds: readonly number[], start: number, end: number,
  ): IAutoMovieStagedCurve | null => AutoMovieKinematicsNumberWriting.write({ scalar, seconds, interval: { start, end } });
  const read = (curve: IAutoMovieStagedCurve | null, second: number): number => {
    assert.ok(curve !== null);
    const values: Float64Array = new Float64Array(1);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "right", values);
    return values[0]!;
  };

  test("a number without keys is the same at every second", (): void => {
    const curve: IAutoMovieStagedCurve | null = write(0.7, [], 1, 4);
    for (const second of [1, 2.3, 4]) assert.equal(read(curve, second), 0.7);
  });

  test("it meets its keys, keeps their order and holds outside of them", (): void => {
    const [seconds, values] = [[1, 2, 5], [3, 1, 0.5]];
    const curve: IAutoMovieStagedCurve | null = write({ keys: values.map((value) => ({ value })) }, seconds, 0, 8);
    seconds.forEach((second, index) => assert.ok(Math.abs(read(curve, second) - values[index]!) < 1e-12));
    assert.equal(read(curve, 0.2), 3);
    assert.ok(Math.abs(read(curve, 7.5) - 0.5) < 1e-12);
    let last: number = Infinity;
    for (let step: number = 0; step <= 400; ++step) {
      const value: number = read(curve, 1 + step / 100);
      assert.ok(value <= last + 1e-12);
      last = value;
    }
  });

  test("a stated rate is met", (): void => {
    // A cubic with value 0 and rate 0 at 0 s, value 1 and rate 3 at 1 s is the cube of the time.
    const curve: IAutoMovieStagedCurve | null = write({ keys: [{ value: 0, rate: 0 }, { value: 1, rate: 3 }] }, [0, 1], 0, 1);
    for (const second of [0.25, 0.5, 0.75]) assert.ok(Math.abs(read(curve, second) - second ** 3) < 1e-12);
  });

  test("a key that never comes counts nothing", (): void => {
    const keys = [{ value: 1 }, { value: 9 }, { value: 3 }];
    assert.deepEqual(write({ keys }, [0, Infinity, 2], 0, 2), write({ keys: [keys[0]!, keys[2]!] }, [0, 2], 0, 2));
    assert.equal(write({ keys }, [Infinity, Infinity, Infinity], 0, 2), null);
  });

  test("monotone interpolation and key holding stay exact across value magnitudes and time scales", (): void => {
    for (const valueScale of [1e-3, 1e4]) {
      for (const timeScale of [1e-2, 1e3]) {
        const seconds = [1 * timeScale, 2 * timeScale, 5 * timeScale];
        const values = [3 * valueScale, 1 * valueScale, 0.5 * valueScale];
        const curve = write({ keys: values.map((value) => ({ value })) }, seconds, 0, 8 * timeScale);
        seconds.forEach((second, index) =>
          assert.ok(Math.abs(read(curve, second) - values[index]!) <= 1e-11 * valueScale),
        );
        assert.ok(Math.abs(read(curve, 0.2 * timeScale) - values[0]!) <= 1e-11 * valueScale);
        assert.ok(Math.abs(read(curve, 7.5 * timeScale) - values[2]!) <= 1e-11 * valueScale);
        let prev = Infinity;
        for (let step = 0; step <= 40; ++step) {
          const val = read(curve, (1 + step * 0.1) * timeScale);
          assert.ok(val <= prev + 1e-11 * valueScale);
          prev = val;
        }
      }
    }
  });

  test.each([2 ** -1026, -(2 ** -1026)])("a slope of %s keeps both interior rates when its reciprocal overflows", (slope) => {
    const seconds = [0, 1, 2, 3];
    const keys = seconds.map((second) => ({ value: second * slope }));
    const curve = write({ keys }, seconds, 0, 3);
    assert.ok(curve);
    assert.equal(curve.coefficients[5], slope);
    assert.equal(curve.coefficients[9], slope);
    assert.equal(read(curve, 1.25), 1.25 * slope);
  });

  test("duplicate-second keys keep the later value and key reads scale linearly from N=32 to 2N=64", (): void => {
    const duplicate = write(
      { keys: [{ value: 1 }, { value: 5 }, { value: 9 }, { value: 4 }] },
      [0, 1, 1, 2],
      0,
      2,
    );
    assert.ok(duplicate !== null);
    assert.ok(Math.abs(read(duplicate, 0) - 1) < 1e-12);
    assert.ok(Math.abs(read(duplicate, 1) - 9) < 1e-12);
    assert.ok(Math.abs(read(duplicate, 2) - 4) < 1e-12);

    const countKeyReads = (count: number): number => {
      let keyReads: number = 0;
      const keys = Array.from({ length: count }, (_, i) => ({
        get value() {
          ++keyReads;
          return Math.sin(i * 0.25);
        },
      }));
      const seconds = Array.from({ length: count }, (_, i) => i * 0.1);
      const curve = write({ keys }, seconds, 0, (count - 1) * 0.1);
      assert.ok(curve !== null);
      assert.equal(curve.times.length, count);
      return keyReads;
    };
    const r32 = countKeyReads(32);
    const r64 = countKeyReads(64);
    assert.equal(r32, 32);
    assert.equal(r64, 64);
  });
});
