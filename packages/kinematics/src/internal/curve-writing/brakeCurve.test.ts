import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { near } from "../test/trial/near";
import { brakeCurve } from "./brakeCurve";

/** Even speed of 3 in one second and 4 in another direction, from 0 s to 2 s. */
const even: IAutoMovieStagedCurve = {
  kind: "place", width: 3, times: Float64Array.of(0, 2), coefficients: Float64Array.of(0, 3, 0, 0, 1, 4, 0, 0, 0, 0, 0, 0),
};
/** A value that goes with an even speed of 2 up to 4 at 2 s. */
const rising: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times: Float64Array.of(0, 2), coefficients: Float64Array.of(0, 2, 0, 0) };
const props = { second: 2, until: 10, soon: 5, sharpest: null } as const;

const readAt = (curve: IAutoMovieStagedCurve, second: number): readonly [values: Float64Array, rates: Float64Array] => {
  const [values, rates]: readonly [Float64Array, Float64Array] = [new Float64Array(curve.width), new Float64Array(curve.width)];
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, second === curve.times[0] ? "right" : "left", values, rates, 0);
  return [values, rates];
};

describe("Braking from the speed that is there", (): void => {
  test("it brakes evenly in one direction, by the sharpest change that is allowed", (): void => {
    const braked = brakeCurve({ ...props, curve: even, sharpest: 2.5 });
    assert.ok(braked !== null);
    assert.deepEqual([...braked.times], [2, 4]);
    const [[begin, rates], [end, rest]] = [readAt(braked, 2), readAt(braked, 4)];
    [6, 9, 0].forEach((value, axis) => near(begin[axis]!, value, 1e-12, `the begin, axis ${axis}`));
    [3, 4, 0].forEach((rate, axis) => near(rates[axis]!, rate, 1e-12, `the speed, axis ${axis}`));
    // Half of the 5 m/s over 2 s, along the way that it had.
    [9, 13, 0].forEach((value, axis) => near(end[axis]!, value, 1e-12, `the end, axis ${axis}`));
    rest.forEach((rate, axis) => near(rate, 0, 1e-12, `the rest, axis ${axis}`));
  });

  test("without a limit it takes until the next moment, and never longer than it is left alone", (): void => {
    assert.equal(brakeCurve({ ...props, curve: even })!.times[1], 5);
    assert.equal(brakeCurve({ ...props, curve: even, until: 3 })!.times[1], 3);
  });

  test("what has set off gently does not stop more sharply than that", (): void => {
    const eased: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times: Float64Array.of(0, 2), coefficients: Float64Array.of(0, 0, 0.5, 0) };
    // 2 per second at a change of 1 per second and second.
    near(brakeCurve({ ...props, curve: eased })!.times[1]!, 4, 1e-12, "the rest");
  });

  test("it comes to rest within its range", (): void => {
    const braked = brakeCurve({ ...props, curve: rising, range: [-1, 5] })!;
    near(readAt(braked, braked.times[1]!)[0][0]!, 5, 1e-12, "the bound");
    assert.equal(brakeCurve({ ...props, curve: rising, range: [-1, 4] }), null, "It has no room.");
  });

  test("what rests already has no way", (): void => {
    assert.equal(brakeCurve({ ...props, curve: { ...rising, coefficients: Float64Array.of(4, 0, 0, 0) } }), null);
  });
});
