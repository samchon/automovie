import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareScalarCurveGroupReader } from "./prepareScalarCurveGroupReader";

describe("prepareScalarCurveGroupReader", (): void => {
  test("matches Cubic.readStagedCurve bit-for-bit across shared times, left/right knots, outside/terminal, and repeats while locating shared times once", (): void => {
    const sharedTimes: Float64Array = Float64Array.of(0, 0.25, 0.6, 1.0, 1.5);
    const otherTimes: Float64Array = Float64Array.of(0, 0.5, 1.5);
    let timeIndexReads: number = 0;
    const watchedTimes: Float64Array = new Proxy(sharedTimes, {
      get(target, prop) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++timeIndexReads;
        return Reflect.get(target, prop, target);
      },
    });
    const makeScalar = (
      times: Float64Array,
      seed: number,
      terminal?: Float64Array,
      repeats?: IAutoMovieStagedCurve["repeats"],
    ): IAutoMovieStagedCurve => {
      const pieces: number = times.length - 1;
      const coefficients: Float64Array = new Float64Array(4 * pieces);
      for (let i: number = 0; i < coefficients.length; ++i)
        coefficients[i] = ((i + 1) * seed) * 0.13 - 0.07 * ((i % 3) - 1);
      return {
        kind: "scalar",
        width: 1,
        times,
        coefficients,
        ...(terminal !== undefined && { terminal }),
        ...(repeats !== undefined && { repeats }),
      };
    };

    const indices: number[] = [];
    const curves: IAutoMovieStagedCurve[] = [];
    for (let k: number = 0; k < 16; ++k) {
      indices.push(k);
      curves.push(makeScalar(watchedTimes, k + 1, k === 2 ? Float64Array.of(9.5) : undefined));
    }
    indices.push(16, 17);
    curves.push(
      makeScalar(otherTimes, 21),
      makeScalar(otherTimes, 22, undefined, { count: 3, rise: Float64Array.of(1.25) }),
    );

    const readGrouped = prepareScalarCurveGroupReader(indices, curves);
    const queries: readonly (readonly [number, AutoMovieCompilerSide])[] = [
      [-0.2, "right"],
      [0, "left"],
      [0, "right"],
      [0.1, "right"],
      [0.25, "left"],
      [0.25, "right"],
      [0.4, "right"],
      [0.6, "left"],
      [0.6, "right"],
      [0.9, "right"],
      [1.0, "left"],
      [1.0, "right"],
      [1.5, "left"],
      [1.5, "right"],
      [2.0, "right"],
      [0.12, "right"],
      [Number.NaN, "right"],
    ];

    for (const withRates of [false, true]) {
      for (const [second, side] of queries) {
        const fastValues: Float64Array = new Float64Array(18);
        const fastRates: Float64Array | null = withRates ? new Float64Array(18) : null;
        const refValues: Float64Array = new Float64Array(18);
        const refRates: Float64Array | null = withRates ? new Float64Array(18) : null;

        const beforeFast: number = timeIndexReads;
        readGrouped(second, side, fastValues, fastRates);
        const fastTimeReads: number = timeIndexReads - beforeFast;

        const beforeRef: number = timeIndexReads;
        for (let i: number = 0; i < curves.length; ++i)
          Cubic.readStagedCurve(curves[i]!, second, side, refValues, refRates, indices[i]!);
        const refTimeReads: number = timeIndexReads - beforeRef;

        if (!Number.isNaN(second) && second > 0 && second < 1.5) {
          assert.ok(
            fastTimeReads < refTimeReads / 8,
            `expected shared times lookup (${fastTimeReads} vs ${refTimeReads}) at ${second}/${side}`,
          );
        }
        for (let k: number = 0; k < 18; ++k) {
          assert.ok(
            Object.is(fastValues[k], refValues[k]),
            `value[${k}] at ${second}/${side}: ${fastValues[k]} !== ${refValues[k]}`,
          );
          if (withRates) {
            assert.ok(
              Object.is(fastRates![k], refRates![k]),
              `rate[${k}] at ${second}/${side}: ${fastRates![k]} !== ${refRates![k]}`,
            );
          }
        }
      }
    }
  });
});
