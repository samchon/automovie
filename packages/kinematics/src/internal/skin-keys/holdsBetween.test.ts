import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { holdsBetween } from "./holdsBetween";

const curveOf = (times: readonly number[], coefficients: readonly number[], repeats?: IAutoMovieStagedCurve.IRepeat): IAutoMovieStagedCurve => ({
  kind: "scalar", width: 1, times: Float64Array.from(times), coefficients: Float64Array.from(coefficients),
  ...(repeats && { repeats }),
});

describe("holdsBetween", (): void => {
  /** 5 up to the second 1, out to 6 and back in one piece up to 2, then 5 again. */
  const wavering: IAutoMovieStagedCurve = curveOf([0, 1, 2, 3], [5, 0, 0, 0, 5, 4, -4, 0, 5, 0, 0, 0]);

  test("reads only the pieces that lie between the seconds", (): void => {
    assert.equal(holdsBetween(wavering, 0, 1, 5), true);
    assert.equal(holdsBetween(wavering, 2, 3, 5), true);
    assert.equal(holdsBetween(wavering, 0, 1.001, 5), false);
    assert.equal(holdsBetween(wavering, 1.999, 3, 5), false);
  });

  test("finds a value that is left and met again between equal ends", (): void => {
    assert.equal(holdsBetween(wavering, 0.5, 2.5, 5), false);
    // A step to another value and back has no slope either.
    assert.equal(holdsBetween(curveOf([0, 1, 2, 3], [5, 0, 0, 0, 6, 0, 0, 0, 5, 0, 0, 0]), 0, 3, 5), false);
  });

  test("takes a curve that comes again as a whole", (): void => {
    const again = (rise: number): IAutoMovieStagedCurve.IRepeat => ({ count: 3, rise: Float64Array.of(rise) });
    assert.equal(holdsBetween(curveOf([0, 1], [5, 0, 0, 0], again(0)), 1.5, 2.5, 5), true);
    assert.equal(holdsBetween(curveOf([0, 1], [5, 0, 0, 0], again(1)), 0, 0.5, 5), false);
    assert.equal(holdsBetween(curveOf([0, 1, 2], [5, 0, 0, 0, 5, 4, -4, 0], again(0)), 2, 3, 5), false);
  });
});
