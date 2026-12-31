import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieBernsteinGrid64, AutoMovieVector3Tuple } from "@automovie/interface";

import { prepareBicubicJet64 } from "./prepareBicubicJet64";

// Bernstein controls of 64 u^3 along a row and of 3 v (1 - v)^2 across the rows.
const ALONG = [0, 0, 0, 64] as const;
const ACROSS = [0, 1, 0, 0] as const;

/** The patch [3 u, 3 v, 64 u^3 * 3 v (1 - v)^2] over the unit square. */
const patch = (): AutoMovieBernsteinGrid64 =>
  ACROSS.map((across: number, row: number): AutoMovieVector3Tuple[] =>
    ALONG.map((along: number, column: number): AutoMovieVector3Tuple => [column, row, along * across]),
  );

describe("prepareBicubicJet64", () => {
  test("reads the point and both partials of a known surface at corners, edges and inside, in each chart width", () => {
    // Quarters and small whole controls leave every step exact, so the closed form must be met exactly.
    const at: readonly number[] = [0, 0.25, 0.5, 0.75, 1];
    for (const [uWidth, vWidth] of [[1, 1], [2, 8], [0.5, 4]] as const) {
      const read = prepareBicubicJet64(patch(), uWidth, vWidth);
      for (const v of at)
        for (const u of at) {
          const across: number = 3 * v * (1 - v) * (1 - v);
          const jet = read(u, v);
          const expected = {
            position: [3 * u, 3 * v, 64 * u * u * u * across],
            uPartial: [3 / uWidth, 0, (192 * u * u * across) / uWidth],
            vPartial: [0, 3 / vWidth, (64 * u * u * u * 3 * (1 - v) * (1 - 3 * v)) / vWidth],
          };
          for (const name of ["position", "uPartial", "vPartial"] as const)
            jet[name].forEach((value: number, axis: number): void =>
              assert.ok(value === expected[name][axis], `${name}[${axis}] at ${u}, ${v}: ${value} != ${expected[name][axis]}`),
            );
        }
    }
  });

  test("keeps equal controls exact and their partials zero at every parameter", () => {
    const point: AutoMovieVector3Tuple = [0.1, -1e9 / 3, 1e-9 / 7];
    const read = prepareBicubicJet64(
      Array.from({ length: 4 }, () => Array.from({ length: 4 }, (): AutoMovieVector3Tuple => [...point])),
      0.3,
      7,
    );
    for (const [u, v] of [[0, 1 / 3], [1 / 7, 0.9], [2 / 3, 1]] as const) {
      const jet = read(u, v);
      assert.deepEqual(jet.position, point);
      assert.ok([...jet.uPartial, ...jet.vPartial].every((value: number): boolean => value === 0));
    }
  });

  test("gives each sample values of its own", () => {
    const read = prepareBicubicJet64(patch(), 1, 1);
    const first = read(0, 0.5);
    const kept = structuredClone(first);
    for (const value of [first.position, first.uPartial, first.vPartial]) value.fill(9);
    assert.deepEqual(read(0, 0.5), kept);
  });

  test("reduces the grid once for all samples at one v", () => {
    let reads: number = 0;
    const grid: AutoMovieBernsteinGrid64 = patch().map((row) =>
      row.map(
        (point: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
          new Proxy(point, {
            get(target, property, receiver): unknown {
              if (property === "0" || property === "1" || property === "2") reads += 1;
              return Reflect.get(target, property, receiver);
            },
          }),
      ),
    );
    const row = (count: number): readonly number[] =>
      Array.from({ length: count }, (_: unknown, k: number): number => k / (count - 1));
    // One blend at a new v reads each of the 48 coordinates once. The rate grid is formed at preparation.
    const shared = prepareBicubicJet64(grid, 1, 1);
    for (const [count, v] of [[8, 0.25], [16, 0.75]] as const) {
      reads = 0;
      for (const u of row(count)) shared(u, v);
      assert.equal(reads, 48, `${count} samples`);
    }
    // A reader for each sample repeats the blend at every one of them.
    for (const count of [8, 16]) {
      reads = 0;
      for (const u of row(count)) prepareBicubicJet64(grid, 1, 1)(u, 0.25);
      assert.ok(reads >= 48 * count, `${count} samples read ${reads}`);
    }
  });
});
