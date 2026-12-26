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
});
