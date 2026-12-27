import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsRankedProgram } from "../../services/AutoMovieKinematicsRankedProgram";
import type { IStructuredRank } from "./IStructuredRank";
import { solveStructuredRanks } from "./solveStructuredRanks";

/** Rows that each ask for one value, over unknowns that may go by 5 to both sides. */
function serve(
  ...ranks: readonly (readonly (readonly [row: readonly number[], value: number])[])[]
): AutoMovieKinematicsRankedProgram.IStep {
  const size: number = ranks[0]![0]![0].length;
  return solveStructuredRanks({
    size,
    weights: new Float64Array(size).fill(1),
    rounds: 200,
    ranks: [
      { kind: "room", lower: new Float64Array(size).fill(-5), upper: new Float64Array(size).fill(5), lines: [] },
      ...ranks.map((rows): IStructuredRank => {
        const values: Float64Array = Float64Array.from(rows, ([, value]) => value);
        return { kind: "rows", rows: rows.map(([row]) => Float64Array.from(row)), lower: values, upper: values, weights: null };
      }),
    ],
  });
}

const LENGTHS: readonly number[] = [1, 10, 31, 32, 33, 64, 1e4, 1e8, 1e12];

describe("Rows of one rank that differ in length", (): void => {
  test("a short row is met beside a longer one that leaves it room", (): void => {
    for (const length of LENGTHS) {
      // x + y = 0 and x - y = 2 hold together only at x = 1 and y = -1.
      const { step, missed } = serve([[[1, -1], 2], [[length, length], 0]]);
      assert.ok(Math.abs(step[0]! - 1) < 1e-4 && Math.abs(step[1]! + 1) < 1e-4, `${length}: ${step.join()}`);
      assert.ok(Math.abs(missed[1]![0]!) < 1e-4, `${length}: ${missed[1]!.join()}`);
    }
  });

  test("two rows in conflict share what is missing by their squares at every ratio", (): void => {
    for (const length of LENGTHS)
      for (const far of [0, -4 * length]) {
        // Least of (length x - length)^2 + (x - far)^2. The farther the short row, the more the long one gives way.
        const wanted: number = Math.max((length * length + far) / (length * length + 1), -5);
        const { step, missed } = serve([[[1], far], [[length], length]]);
        assert.ok(Math.abs(step[0]! - wanted) <= 1e-9, `${length}, ${far}: ${step[0]} in place of ${wanted}`);
        // The answer keeps the given order of the rows: the first one is the short one.
        assert.ok(Math.abs(missed[1]![0]! - (step[0]! - far)) <= 1e-9 * Math.max(1, -far), `${length}: ${missed[1]!.join()}`);
      }
  });

  test("a chain of lengths without a gap stays one rank", (): void => {
    // Each length is a tenth of the one before, so every neighbour still shares with the next.
    // Least of the sum of (l x - l t)^2 is the mean of the targets, weighted by the squares.
    const asked: readonly (readonly [number, number])[] = [[100, 1], [10, 0], [1, 1]];
    const weigh = (value: (target: number) => number): number =>
      asked.reduce((sum, [length, target]) => sum + length * length * value(target), 0);
    const { step } = serve(asked.map(([length, target]) => [[length], length * target] as const));
    assert.ok(Math.abs(step[0]! - weigh((target) => target) / weigh(() => 1)) < 1e-5, `${step[0]}`);
  });

  test("a short row that only repeats the longer one does not throw the step far away", (): void => {
    for (const length of [1, 1e8]) {
      // Beyond the longer row only a billionth of y is left, so y = 1e9 would meet both rows.
      const { step } = serve([[[length, 0], length], [[1, 1e-9], 2]]);
      assert.ok(Math.abs(step[1]!) < 0.05, `${length}: ${step.join()}`);
    }
  });

  test("a row whose slope is only the rounding of a longer one does not move the step", (): void => {
    // The nearest way to x + y = 1 is half of each. The other row is off by 1e-17 and may miss a thousandth.
    const bounds = (value: number): Float64Array => Float64Array.of(1, value);
    for (const rounding of [0, 1e-17, -1e-17])
      for (const slope of [1e-17, 1e-9]) {
        const { step } = solveStructuredRanks({
          size: 2,
          weights: Float64Array.of(1, 1),
          rounds: 200,
          miss: 1e-3,
          ranks: [
            { kind: "room", lower: Float64Array.of(-5, -5), upper: Float64Array.of(5, 5), lines: [] },
            { kind: "rows", rows: [Float64Array.of(1, 1), Float64Array.of(slope, 0)], lower: bounds(rounding), upper: bounds(rounding), weights: null },
          ],
        });
        for (const value of step) assert.ok(Math.abs(value - 0.5) < 1e-5, `${slope}, ${rounding}: ${step.join()}`);
      }
  });

  test("a row of which the others leave only rounding moves nothing, however much it asks for", (): void => {
    // The foot of a straight leg keeps its place and attitude while the hip rises. Hip, knee and ankle
    // turn by about 1e-15 rad, so what the height row has left behind the others is the rounding of its slopes.
    const [turn, slip]: readonly [number, number] = [180 / Math.PI, 4.5e-15];
    const held: readonly (readonly number[])[] = [
      [0, 1000, -3.9e-30, -8.9e-14, -1.8e-14, 125, 0],
      [-1000, 0, -2.8e-14, -625, -125, -1.8e-14, 0],
      [turn, -slip, 1.2e-15, turn, turn, 3.7e-15, -1.1e-14],
      [-slip, 1.2e-31, turn, -1.2e-15, -1.2e-15, -5.6e-32, turn],
      [slip, turn, -1.4e-31, -3.7e-15, -3.7e-15, turn, 6.7e-31],
    ];
    const height: readonly number[] = [3.9e-30, 9e-14, -2.2e-46, -7.2e-30, -9.9e-31, 3.4e-14, 1.4e-61];
    const size: number = height.length;
    const least: number = -2451.6625;
    const rows: readonly (readonly number[])[] = [held[0]!, height, ...held.slice(1)];
    const asked: Float64Array = Float64Array.from(rows, (row) => (row === height ? least : 0));
    for (const ranks of [[rows], [held, [height]]]) {
      const { step, missed, stopped } = solveStructuredRanks({
        size,
        weights: new Float64Array(size).fill(1),
        rounds: 400,
        ranks: [
          { kind: "room", lower: new Float64Array(size).fill(-Infinity), upper: new Float64Array(size).fill(Infinity), lines: [] },
          ...ranks.map((own): IStructuredRank => {
            const bounds: Float64Array = own === rows ? asked : Float64Array.from(own, (row) => (row === height ? least : 0));
            return { kind: "rows", rows: own.map((row) => Float64Array.from(row)), lower: bounds, upper: bounds, weights: null };
          }),
        ],
      });
      assert.equal(stopped, "settled");
      assert.ok(step.every((value) => Math.abs(value) < 1e-6), step.join());
      const own: readonly number[] = missed.slice(1).flatMap((values) => [...values]);
      assert.equal(own.filter((value) => Math.abs(value) > 1e-3).length, 1);
      assert.ok(own.some((value) => Math.abs(value + least) < 1e-6), own.join());
    }
  });

  test("a weaker rank moves only what both rows leave", (): void => {
    // The rows of the first rank fix x and y, and only z is left to the second one.
    const { step, missed } = serve([[[1, -1, 0], 2], [[1e8, 1e8, 0], 0]], [[[1, 0, 0], 4], [[0, 0, 1], 3]]);
    for (const [index, value] of [1, -1, 3].entries()) assert.ok(Math.abs(step[index]! - value) < 1e-4, step.join());
    assert.ok(Math.abs(missed[2]![0]! + 3) < 1e-4 && Math.abs(missed[2]![1]!) < 1e-4, missed[2]!.join());
  });
});
