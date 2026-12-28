import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { drawStraight } from "./drawStraight";

const read = (curve: IAutoMovieStagedCurve, second: number, side: "left" | "right"): number => {
  const value: Float64Array = new Float64Array(curve.width);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, value);
  return value[0]!;
};

describe("Numbers as straight pieces", (): void => {
  test("a wave is met everywhere, however its middle lies", (): void => {
    const wave = (second: number): number => AutoMovieGeometryMath.sin(2 * Math.PI * second);
    const curve = drawStraight((_, second) => [wave(second)], [0, 1], "scalar", 0.01, 1e-3)!;
    for (let step: number = 0; step <= 1000; ++step) assert.ok(Math.abs(read(curve, step / 1000, "left") - wave(step / 1000)) < 0.02);
    assert.ok(curve.times.length < 100);
  });

  test("what never changes is one piece, and what jumps at a cut keeps both of its sides", (): void => {
    const still = drawStraight(() => [1, 2, 3], [0, 0.5, 2], "place", 0.01, 1e-3)!;
    assert.deepEqual([Array.from(still.times), Array.from(still.coefficients)], [[0, 2], [1, 0, 0, 0, 2, 0, 0, 0, 3, 0, 0, 0]]);
    const jump = drawStraight(({ start }) => [start], [0, 0.5, 2], "scalar", 0.01, 1e-3)!;
    assert.deepEqual([read(jump, 0.5, "left"), read(jump, 0.5, "right")], [0, 0.5]);
  });

  test("a jump that nobody named ends at the shortest piece, and what cannot be read has no curve", (): void => {
    const step = drawStraight((_, second) => [second < 0.3 ? 0 : 1], [0, 1], "scalar", 0.01, 1e-3)!;
    assert.deepEqual([read(step, 0.298, "right"), read(step, 0.302, "right")], [0, 1]);
    assert.equal(drawStraight((_, second) => (second > 0.6 ? null : [0]), [0, 1], "scalar", 0.01, 1e-3), null);
  });
});

test("an unnamed jump between adjacent seconds is undecided", (): void => {
  let calls = 0;
  const drawn = drawStraight((_, second) => {
    assert.ok(++calls < 400);
    return [second < 1.3 ? 0 : 1];
  }, [1, 2], "scalar", 0.01, 1e-18);
  assert.equal(drawn, null);
});
