import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { test } from "vitest";
import type { IAutoMovieProceduralPattern } from "@automovie/interface";

import { countMath } from "../test/material/countMath";
import { proceduralOracle } from "../test/material/proceduralOracle";
import { evaluateProceduralPattern } from "./evaluateProceduralPattern";

test("products skip trailing factors and share repeated profile reads at one point", () => {
  let reads: number = 0;
  const input: IAutoMovieProceduralPattern = {
    type: "constant", get value(): number { ++reads; return 1; },
  };
  const profile: IAutoMovieProceduralPattern = { type: "sine", of: input };
  const squared: IAutoMovieProceduralPattern = { type: "product", of: [profile, profile] };
  assert.equal(evaluateProceduralPattern({
    type: "product", of: [{ type: "constant", value: 0 }, squared],
  }, 1, [0, 0, 0]), 0);
  assert.equal(reads, 0);
  for (const n of [8, 16]) {
    reads = 0;
    for (let i: number = 0; i < n; ++i)
      assert.ok(evaluateProceduralPattern(squared, 1, [i, 0, 0]) > 0);
    assert.equal(reads, n);
  }
});

const SPACE: IAutoMovieProceduralPattern.IPlace = {
  x: { type: "coordinate", direction: { x: 1, y: 0, z: 0 } },
  y: { type: "coordinate", direction: { x: 0, y: 1, z: 0 } },
  z: { type: "coordinate", direction: { x: 0, y: 0, z: 1 } },
};
const POINT: readonly [number, number, number] = [0.3, -0.7, 0.45];

test("serialized copies of a noise read its corners once, also behind other sites", (): void => {
  for (const sites of [4, 8]) {
    const own: IAutoMovieProceduralPattern[] = Array.from(
      { length: sites },
      (_: unknown, layer: number): IAutoMovieProceduralPattern => ({
        type: "noise", layer, octaves: 1, gain: 0.5, lacunarity: 2, at: SPACE,
      }),
    );
    const twice: IAutoMovieProceduralPattern = {
      type: "sum",
      of: [...own, ...(JSON.parse(JSON.stringify(own)) as IAutoMovieProceduralPattern[])],
    };
    const run = countMath("imul", (): number => evaluateProceduralPattern(twice, 9, POINT));
    assert.ok(nclose(run.value, proceduralOracle.value(twice, 9, POINT), 1e-12));
    // Nine products make a key and 56 the eight corners.
    assert.ok(run.calls <= 65 * sites, `${run.calls} products for ${sites} sites`);
    const apart = countMath("imul", (): void => {
      for (const node of twice.of) evaluateProceduralPattern(node, 9, POINT);
    });
    assert.ok(apart.calls > 65 * sites);
  }
  // Each setting that differs makes another field.
  const base: IAutoMovieProceduralPattern.INoise = {
    type: "noise", layer: 1, octaves: 2, gain: 0.5, lacunarity: 2, at: SPACE,
  };
  for (const other of [{ layer: 2 }, { octaves: 3 }, { gain: 0.25 }, { lacunarity: 1.5 }, { at: { ...SPACE, z: SPACE.x } }]) {
    const pair: IAutoMovieProceduralPattern = { type: "sum", of: [base, { ...base, ...other }] };
    assert.ok(nclose(evaluateProceduralPattern(pair, 9, POINT), proceduralOracle.value(pair, 9, POINT), 1e-12));
  }
});

test("both cell ranks are right in either order, and a second rank supplies the first", (): void => {
  const rank = (nearest: 1 | 2, layer: number): IAutoMovieProceduralPattern => ({
    type: "cells", layer, nearest, at: JSON.parse(JSON.stringify(SPACE)) as IAutoMovieProceduralPattern.IPlace,
  });
  // Weights keep the ranks apart in the sum.
  const read = (nodes: readonly IAutoMovieProceduralPattern[]): { value: number; calls: number } => {
    const pattern: IAutoMovieProceduralPattern = {
      type: "sum",
      of: nodes.map((node, i): IAutoMovieProceduralPattern => ({
        type: "product", of: [{ type: "constant", value: i + 1 }, node],
      })),
    };
    const run = countMath("imul", (): number => evaluateProceduralPattern(pattern, 9, POINT));
    assert.ok(nclose(run.value, proceduralOracle.value(pattern, 9, POINT), 1e-12));
    return run;
  };
  const search = (layer: number): number => read([rank(2, layer)]).calls;
  read([rank(1, 3), rank(2, 3), rank(1, 3)]);
  for (const sites of [2, 4]) {
    const layers: readonly number[] = Array.from({ length: sites }, (_: unknown, i: number): number => i + 3);
    const bound: number = layers.reduce((sum: number, layer: number): number => sum + search(layer), 0);
    const nodes: readonly IAutoMovieProceduralPattern[] = [
      ...layers.map((layer) => rank(2, layer)),
      ...layers.map((layer) => rank(1, layer)),
    ];
    assert.ok(read(nodes).calls <= bound);
    assert.ok(nodes.reduce((sum: number, node): number => sum + read([node]).calls, 0) > bound);
  }
});

test("a point is asked for once by all coordinates and never by a branch that is skipped", (): void => {
  for (const count of [4, 8]) {
    let asked: number = 0;
    const point = (): readonly [number, number, number] => {
      ++asked;
      return [2, 3, 5];
    };
    const coordinates: IAutoMovieProceduralPattern[] = Array.from(
      { length: count },
      (_: unknown, i: number): IAutoMovieProceduralPattern => ({
        type: "coordinate", direction: { x: i, y: 1, z: -1 },
      }),
    );
    // The sum of 2 i + 3 - 5 over i below count.
    assert.equal(evaluateProceduralPattern({ type: "sum", of: coordinates }, 1, point), count * (count - 1) - 2 * count);
    assert.equal(asked, 1);
    for (const node of coordinates) evaluateProceduralPattern(node, 1, point);
    assert.equal(asked, 1 + count);
    evaluateProceduralPattern({ type: "product", of: [{ type: "constant", value: 0 }, ...coordinates] }, 1, point);
    evaluateProceduralPattern({ type: "ramp", of: coordinates[0]!, keys: [{ at: 0, value: 7 }] }, 1, point);
    assert.equal(asked, 1 + count);
  }
});

test("a projection keeps its value where a quotient, a product or a partial sum leaves the range", (): void => {
  const project = (
    direction: readonly [number, number, number],
    point: readonly [number, number, number],
    scale?: number,
  ): number =>
    evaluateProceduralPattern(
      { type: "coordinate", direction: { x: direction[0], y: direction[1], z: direction[2] } },
      1,
      point,
      scale,
    );
  // Powers of two leave each true value representable.
  assert.equal(project([2 ** 100, 2 ** 100, 1], [2 ** 1000, -(2 ** 1000), 3]), 3);
  assert.equal(project([1, 1, 1], [2 ** 1023, 2 ** 1023, -(2 ** 1023)]), 2 ** 1023);
  assert.equal(project([2 ** -1000, 0, 0], [3 * 2 ** 600, 0, 0], 2 ** -600), 3 * 2 ** 200);
  assert.equal(project([2 ** 700, 0, 0], [3 * 2 ** -600, 0, 0], 2 ** 600), 3 * 2 ** -500);
});

test("a ramp finds its interval by halving and blends exactly across cancelling and overflowing spans", (): void => {
  const x: IAutoMovieProceduralPattern = SPACE.x;
  for (const count of [1025, 2049]) {
    let reads: number = 0;
    const keys: IAutoMovieProceduralPattern.IRampKey[] = Array.from(
      { length: count },
      (_: unknown, i: number): IAutoMovieProceduralPattern.IRampKey => ({
        get at(): number {
          ++reads;
          return i;
        },
        value: i * i,
      }),
    );
    // Two ends, two reads for each halving of the intervals and four for the blend.
    const bound: number = 2 + 2 * Math.ceil(Math.log2(count - 1)) + 4;
    for (const [at, expected] of [
      [-1, 0],
      [0.25, 0.25],
      [count - 2 + 0.75, (count - 2) ** 2 + 0.75 * (2 * count - 3)],
      [(count - 1) / 2, ((count - 1) / 2) ** 2],
      [count, (count - 1) ** 2],
    ] as const) {
      reads = 0;
      assert.equal(evaluateProceduralPattern({ type: "ramp", of: x, keys }, 1, [at, 0, 0]), expected);
      assert.ok(reads <= bound, `${reads} reads of ${count} keys at ${at}`);
    }
    reads = 0;
    proceduralOracle.value({ type: "ramp", of: x, keys }, 1, [count - 1.25, 0, 0]);
    assert.ok(reads > bound);
  }
  // The identity stays the identity whatever its ends are.
  for (const [low, high, at] of [
    [-1e300, 1e300, 0.25],
    [-(2 ** 1023), 2 ** 1023, 0.25],
    [0, 2 ** 1000, 2 ** -60],
  ] as const)
    assert.equal(
      evaluateProceduralPattern(
        { type: "ramp", of: x, keys: [{ at: low, value: low }, { at: high, value: high }] },
        1,
        [at, 0, 0],
      ),
      at,
    );
});
