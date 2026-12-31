import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { sampleSimplex } from "../test/engine/sampleSimplex";
import { boundTurn } from "./boundTurn";

type IRow = readonly [number, number, number];

const DEGREES: number = Math.PI / 180;

/** A direction that leans from the z axis toward an azimuth, with a length. */
function lean(tilt: number, azimuth: number, length: number = 1): IRow {
  return [
    length * Math.sin(tilt * DEGREES) * Math.cos(azimuth * DEGREES),
    length * Math.sin(tilt * DEGREES) * Math.sin(azimuth * DEGREES),
    length * Math.cos(tilt * DEGREES),
  ];
}

/** The angle between two directions, by the lengths of their unit sum and difference. */
function angleOf(a: readonly number[], b: readonly number[]): number {
  const [p, q] = [a, b].map((row) => row.map((value) => value / Math.hypot(...row)));
  const length = (sign: number): number => Math.hypot(...p!.map((value, k) => value + sign * q![k]!));
  return 2 * Math.atan2(length(-1), length(1)) / DEGREES;
}

/** The greatest angle met over a triangle whose corners hold two rows of directions. */
function sampleTurn(here: readonly IRow[], there: readonly IRow[]): number {
  let most: number = 0;
  for (const shares of sampleSimplex([[1, 0, 0], [0, 1, 0], [0, 0, 1]])) {
    const blend = (rows: readonly IRow[]): number[] =>
      [0, 1, 2].map((k) => rows.reduce((sum, row, i) => sum + shares[i]! * row[k]!, 0));
    most = Math.max(most, angleOf(blend(here), blend(there)));
  }
  return most;
}

describe("boundTurn", (): void => {
  test("is the greatest corner angle where one side is constant, whatever the lengths", (): void => {
    const level: readonly IRow[] = [lean(0, 0), lean(0, 0), lean(0, 0)];
    for (const tilt of [1e-6, 3, 40, 80]) {
      const leaning: readonly IRow[] = [lean(tilt, 70, 5), lean(0, 0, 0.5), lean(tilt / 2, 200)];
      for (const bound of [boundTurn(leaning, level), boundTurn(level, leaning)])
        assert.ok(Math.abs(bound - tilt) <= 1e-9, `${bound} for ${tilt}`);
    }
    assert.equal(boundTurn(level, level), 0);
  });

  test("holds every angle sampled over a piece and stays near it", (): void => {
    let pieces: number = 0;
    for (const spread of [2, 10, 30])
      for (const turn of [0.5, 5, 20])
        for (let k: number = 0; k < 12; ++k) {
          const here: readonly IRow[] = [0, 1, 2].map((i) => lean(spread, 120 * i + 17 * k, 1 + i * k / 12));
          const there: readonly IRow[] = [0, 1, 2].map((i) =>
            lean(spread + (i === 0 ? turn : 0), 120 * i + 17 * k + (i === 1 ? turn : 0)));
          const bound: number = boundTurn(here, there);
          const sampled: number = sampleTurn(here, there);
          assert.ok(bound >= sampled - 1e-9, `${bound} below ${sampled}`);
          // A cone of 30 degrees at one end and lengths of one to three at the other leave this much.
          assert.ok(bound <= 180 && (spread > 2 || turn > 0.5 || bound < sampled + 3), `${bound} above ${sampled}`);
          ++pieces;
        }
    assert.equal(pieces, 108);
  });

  test("keeps directions that turn far, but together, near nothing", (): void => {
    const rows: readonly IRow[] = [lean(50, 0), lean(50, 120), lean(50, 240)];
    assert.ok(boundTurn(rows, rows.map((row): IRow => [2 * row[0], 2 * row[1], 2 * row[2]])) <= 1e-9);
  });

  test("gives 180 for what it cannot bound and no number of degrees without a direction", (): void => {
    const level: readonly IRow[] = [lean(0, 0), lean(0, 0), lean(0, 0)];
    // The first side passes through the opposite of the second.
    assert.equal(boundTurn([lean(0, 0), lean(180, 0), lean(90, 0)], level), 180);
    assert.equal(boundTurn([[0, 0, 0], lean(0, 0), lean(0, 0)], level), Infinity);
  });
});
