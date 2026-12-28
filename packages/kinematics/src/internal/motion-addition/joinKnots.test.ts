import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { joinKnots } from "./joinKnots";
import { multiplyPieces } from "./multiplyPieces";
import { rampPieces } from "./rampPieces";
import { scalarPieces } from "./scalarPieces";
import { sumPieces } from "./sumPieces";

test.each([16, 32])("zero or one knot needs none of %i stated seconds", (count) => {
  let reads = 0;
  const stated = new Proxy(Array.from({ length: count }, (_, i) => i * 1e-10), {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
      return Reflect.get(target, key, receiver);
    },
  });
  const only = Float64Array.of(-0);
  assert.deepEqual(joinKnots([], stated), new Float64Array(0));
  const one = joinKnots([new Float64Array(0), only], stated);
  assert.deepEqual(one, only);
  assert.notEqual(one, only);
  assert.equal(reads, 0);
  const both = Float64Array.of(0, 1e-10);
  assert.deepEqual(joinKnots([both], stated), both);
  function* broken(): Iterable<number> { yield 1; throw new Error("broken iterator"); }
  assert.throws(() => joinKnots([only], broken()), /broken iterator/u);
});

function read(curve: IAutoMovieStagedCurve, second: number): number {
  const value: Float64Array = new Float64Array(1);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "right", value);
  return value[0]!;
}

test("a rounded join takes the falling ramp in both orders of the factors", (): void => {
  const down: number = 6 - 0.6;
  const knot: number = 4.8 + 0.6;
  assert.ok(knot < down);
  const held: IAutoMovieStagedCurve = scalarPieces([0, knot, 6], [1, 0, 0, 0, 2, 0, 0, 0]);
  const ramp: IAutoMovieStagedCurve = rampPieces(0.6, 0, 6);
  for (const [a, b] of [[held, ramp], [ramp, held]] as const) {
    const sum: IAutoMovieStagedCurve = sumPieces([a, b], [0, 6]);
    const product: IAutoMovieStagedCurve | number = multiplyPieces(a, b, 0.5);
    assert.ok(typeof product !== "number");
    for (const [second, scale] of [[5.7, 0.5], [6, 0]] as const) {
      assert.ok(Math.abs(read(sum, second) - (2 + scale)) < 1e-12);
      assert.ok(Math.abs(read(product, second) - 2 * scale) < 1e-12);
    }
  }
});

test("a stated interval one unit in the last place wide survives a nearby end", (): void => {
  const at: number = 1 + Number.EPSILON;
  const changes: IAutoMovieStagedCurve = scalarPieces([0, 1, 2], [2, 0, 0, 0, 3, 0, 0, 0]);
  const ends: IAutoMovieStagedCurve = scalarPieces([0, at], [5, 0, 0, 0]);
  const merged: IAutoMovieStagedCurve = sumPieces([changes, ends], [1]);
  assert.equal(read(merged, 1.5), 3);
  const separate: IAutoMovieStagedCurve = sumPieces([changes, ends], [1, at]);
  assert.deepEqual([...separate.times], [0, 1, at, 2]);
  assert.equal(read(separate, 1), 8);
  assert.equal(read(separate, at), 3);
  const later: IAutoMovieStagedCurve = scalarPieces([0, 1 + 2e-9], [5, 0, 0, 0]);
  const distinct: IAutoMovieStagedCurve = sumPieces([changes, later], []);
  assert.equal(read(distinct, 1), 8);
  assert.equal(read(distinct, 1 + 2e-9), 3);
});
