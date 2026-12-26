import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsRankedProgram } from "../../services/AutoMovieKinematicsRankedProgram";
import { cascadeEquations } from "../test/cascadeEquations";
import { enumerateRanks } from "../test/enumerateRanks";
import { solveRanks } from "./solveRanks";

type IRow = readonly number[];
type IMadeRank = { readonly rows: readonly IRow[]; readonly lower: readonly number[]; readonly upper: readonly number[] };

const chance = (seed: number): (() => number) => {
  let state: number = seed;
  return (): number => {
    state = (state * 48271) % 2147483647;
    return (2 * state) / 2147483647 - 1;
  };
};
const list = <Value>(length: number, make: (index: number) => Value): Value[] => Array.from({ length }, (_, index) => make(index));
const dot = (left: ArrayLike<number>, right: ArrayLike<number>): number => Array.from(left).reduce((sum, value, index) => sum + value * right[index]!, 0);
const solve = (size: number, ranks: readonly IMadeRank[]): AutoMovieKinematicsRankedProgram.IStep => solveRanks({
  size, start: null, rounds: 1_000, weights: new Float64Array(size).fill(1),
  ranks: ranks.map(({ rows, lower, upper }) => ({ matrix: Float64Array.from(rows.flat()), lower: Float64Array.from(lower), upper: Float64Array.from(upper), weights: null })),
});
const box = (size: number, half: number): IMadeRank => ({
  rows: list(size, (row) => list(size, (column) => Number(row === column))), lower: list(size, () => -half), upper: list(size, () => half),
});
const worstOf = (left: ArrayLike<number>, right: ArrayLike<number>): number => Array.from(left).reduce((worst, value, index) => Math.max(worst, Math.abs(value - right[index]!)), 0);

describe("Ranks solved one inside the other", (): void => {
  test("equations agree with a cascade through null spaces, also when a row repeats a stronger one", (): void => {
    const next: () => number = chance(7);
    let worst: number = 0;
    for (let trial: number = 0; trial < 200; ++trial) {
      const size: number = 3 + (trial % 12);
      const ranks: IMadeRank[] = [];
      for (let rank: number = 0; rank < 3; ++rank) {
        const count: number = 1 + ((trial + rank) % 4);
        const rows: IRow[] = list(count, () => list(size, next));
        const lower: number[] = list(count, next);
        if (rank === 1 && trial % 3 === 0) rows[0] = ranks[0]!.rows[0]!;
        ranks.push({ rows, lower, upper: lower });
      }
      const answer: AutoMovieKinematicsRankedProgram.IStep = solve(size, ranks);
      assert.equal(answer.stopped, "settled");
      const expected: number[] = cascadeEquations(size, ranks.map(({ rows, lower }) => ({ rows, values: lower })));
      worst = Math.max(worst, worstOf(answer.step, expected) / Math.max(1, Math.sqrt(dot(expected, expected))));
    }
    // The softness is taken out until a step is a millionth of the way.
    assert.ok(worst < 1e-6, `${worst}`);
  });

  test("ranges agree with a trial of every set of rows at a bound", (): void => {
    const next: () => number = chance(11);
    let worst: number = 0;
    for (let trial: number = 0; trial < 60; ++trial) {
      const size: number = 2 + (trial % 2);
      const wishes: IMadeRank[] = list(2, (rank) => {
        const count: number = 1 + ((trial + rank) % 2);
        const lower: number[] = list(count, next);
        return { rows: list(count, () => list(size, next)), lower, upper: lower.map((value, row) => value + (row % 2 ? 0 : 0.2)) };
      });
      worst = Math.max(worst, worstOf(solve(size, [box(size, 0.5), ...wishes]).step, enumerateRanks(size, 0.5, wishes)));
    }
    assert.ok(worst < 1e-5, `${worst}`);
  });

  test("no admissible point nearby serves a rank better without costing a stronger one", (): void => {
    const next: () => number = chance(13);
    for (let trial: number = 0; trial < 100; ++trial) {
      const size: number = 2 + (trial % 6);
      const wishes: IMadeRank[] = list(2, (rank) => {
        const count: number = 1 + ((trial + rank) % 4);
        const lower: number[] = list(count, () => 1.5 * next());
        return { rows: list(count, () => list(size, next)), lower, upper: lower.map((value, row) => value + (row % 2 ? 0 : 0.3)) };
      });
      const costs = (point: ArrayLike<number>): number[] => [
        ...wishes.map(({ rows, lower, upper }) => Math.sqrt(rows.reduce((sum, row, index) => {
          const value: number = dot(row, point);
          return sum + Math.max(0, lower[index]! - value, value - upper[index]!) ** 2;
        }, 0))),
        Math.sqrt(dot(point, point)),
      ];
      const { step } = solve(size, [box(size, 0.5), ...wishes]);
      assert.ok(step.every((value) => Math.abs(value) < 0.5 + 1e-6));
      const reached: number[] = costs(step);
      for (let probe: number = 0; probe < 1_000; ++probe) {
        const width: number = [0.1, 0.03, 0.01, 0.003, 0.001, 0.0003, 0.0001][probe % 7]!;
        const other: number[] = costs(step.map((value) => Math.max(-0.5, Math.min(0.5, value + width * next()))));
        // At a flat least miss a step costs its square there and gains itself below, so nearly nothing may be given.
        const rank: number = other.findIndex((cost, index) => Math.abs(cost - reached[index]!) >= 1e-5);
        assert.ok(rank < 0 || other[rank]! > reached[rank]! || other.slice(0, rank).some((cost, index) => cost > reached[index]! + 1e-12), `${trial}: rank ${rank}`);
      }
    }
  });

  test("a weaker rank changes nothing that a stronger one misses", (): void => {
    const next: () => number = chance(3);
    for (let trial: number = 0; trial < 60; ++trial) {
      const size: number = 3 + (trial % 5);
      const make = (count: number): IMadeRank => {
        const lower: number[] = list(count, () => 2 * next());
        return { rows: list(count, () => list(size, next)), lower, upper: lower };
      };
      const ranks: IMadeRank[] = [box(size, 0.4), make(2), make(3)];
      const { missed: with3 } = solve(size, ranks);
      const { missed: with2 } = solve(size, ranks.slice(0, 2));
      assert.ok(worstOf(with3[1]!, with2[1]!) < 1e-9);
    }
  });

  test("a pressure is what the first weaker miss gains when the bound moves", (): void => {
    const next: () => number = chance(11);
    let compared: number = 0;
    for (let trial: number = 0; trial < 80; ++trial) {
      const size: number = 4 + (trial % 5);
      const limits: IMadeRank = { ...box(size, 0), lower: list(size, () => -0.55 - 0.25 * next()), upper: list(size, () => 0.55 + 0.25 * next()) };
      const make = (count: number, reach: number): IMadeRank => {
        const lower: number[] = list(count, () => reach * next());
        return { rows: list(count, () => list(size, next)), lower, upper: lower };
      };
      const ranks: readonly IMadeRank[] = [limits, make(1, 0.3), make(2, 3)];
      const { missed, active, pressures } = solve(size, ranks);
      const half = (missed2: Float64Array): number => dot(missed2, missed2) / 2;
      if (half(missed[2]!) < 1e-4) continue;
      for (const rank of [0, 1])
        active[rank]!.forEach((row, place): void => {
          const above: boolean = rank === 1 || Math.abs(dot(ranks[rank]!.rows[row]!, solve(size, ranks).step) - ranks[rank]!.upper[row]!) < 1e-7;
          const moved = (by: number): number => half(solve(size, ranks.map((made, index) => index !== rank ? made : {
            ...made,
            lower: made.lower.map((value, at) => value + (at === row && (rank === 1 || !above) ? by : 0)),
            upper: made.upper.map((value, at) => value + (at === row && above ? by : 0)),
          })).missed[2]!);
          const pressure: number = pressures[rank]![place]!;
          assert.ok(rank === 1 || (above ? pressure <= 1e-9 : pressure >= -1e-9), `${trial}: sign of ${pressure}`);
          const slope: number = (moved(1e-4) - moved(-1e-4)) / 2e-4;
          assert.ok(Math.abs(slope - pressure) < 1e-3 * Math.max(1, Math.abs(pressure)), `${trial}: ${pressure} against ${slope}`);
          ++compared;
        });
    }
    assert.ok(compared > 200, `${compared}`);
  });

  test("without a weaker miss a pressure is what the shortest vector gains", (): void => {
    const { active, pressures } = solve(2, [{ rows: [[1, 0]], lower: [-Infinity], upper: [0.5] }, { rows: [[1, 1]], lower: [3], upper: [3] }]);
    assert.deepEqual(active.map((held) => [...held]), [[0], [0]]);
    // x = 0.5 and y = 2.5. Half the square of the vector changes by x - y with the first bound and by y with the sum.
    assert.ok(Math.abs(pressures[0]![0]! + 2) < 1e-9);
    assert.ok(Math.abs(pressures[1]![0]! - 2.5) < 1e-9);
  });

  test("a first rank that contradicts itself shares what is missing", (): void => {
    const { step, missed } = solve(1, [{ rows: [[1], [1]], lower: [1, 2], upper: [1, 2] }]);
    assert.ok(Math.abs(step[0]! - 1.5) < 1e-9);
    assert.ok(worstOf(missed[0]!, [0.5, -0.5]) < 1e-9);
  });

  test("equal programs give equal bits, whatever was solved between them", (): void => {
    const next: () => number = chance(5);
    const make = (size: number): readonly IMadeRank[] => {
      const lower: number[] = list(3, () => 2 * next());
      return [box(size, 0.5), { rows: list(3, () => list(size, next)), lower, upper: lower }];
    };
    const programs: (readonly IMadeRank[])[] = list(10, (index) => make(3 + (index % 4)));
    const forward: Float64Array[] = programs.map((ranks) => solve(ranks[0]!.rows.length, ranks).step);
    const backward: Float64Array[] = programs.slice().reverse().map((ranks) => solve(ranks[0]!.rows.length, ranks).step).reverse();
    assert.deepEqual(backward, forward);
  });

  test("used-up rounds are told and leave what the stronger ranks reached", (): void => {
    const { stopped, step } = solveRanks({
      size: 2, start: null, rounds: 1, weights: Float64Array.of(1, 1),
      ranks: [
        { matrix: Float64Array.of(1, 0, 0, 1), lower: Float64Array.of(-1, -1), upper: Float64Array.of(1, 1), weights: null },
        { matrix: Float64Array.of(1, 1, 1, -1), lower: Float64Array.of(9, -9), upper: Float64Array.of(9, 9), weights: null },
        { matrix: Float64Array.of(0, 1), lower: Float64Array.of(-5), upper: Float64Array.of(-5), weights: null },
      ],
    });
    assert.equal(stopped, "rounds");
    assert.deepEqual([...step], [0, 0]);
  });

  test("zero-weight rows still report exact misses and active flags against the solved step", (): void => {
    const answer = solveRanks({
      size: 1,
      start: null,
      rounds: 50,
      weights: Float64Array.of(1),
      ranks: [
        {
          matrix: Float64Array.of(1, 1),
          lower: Float64Array.of(2, -Infinity),
          upper: Float64Array.of(2, 1),
          weights: Float64Array.of(1, 0),
        },
      ],
    });
    assert.equal(answer.stopped, "settled");
    assert.ok(Math.abs(answer.step[0]! - 2) < 1e-9);
    assert.ok(Math.abs(answer.missed[0]![1]! - 1) < 1e-9);
    assert.ok(answer.active[0]!.includes(1));
  });

  test("start preserves bit-identical cold-start solution on near-tight and sub-tolerance bounds", (): void => {
    const tight = {
      size: 1,
      rounds: 100,
      weights: Float64Array.of(1),
      ranks: [
        {
          matrix: Float64Array.of(1, 1),
          lower: Float64Array.of(1, 1.0000005),
          upper: Float64Array.of(Infinity, Infinity),
          weights: null,
        },
      ],
    } as const;
    assert.deepEqual(solveRanks({ ...tight, start: [Int32Array.of(0)] }), solveRanks({ ...tight, start: null }));

    const subTolerance = {
      size: 2,
      rounds: 100,
      weights: Float64Array.of(1, 1),
      ranks: [
        {
          matrix: Float64Array.of(1, 0, 0, 1),
          lower: Float64Array.of(1, 5e-7),
          upper: Float64Array.of(Infinity, Infinity),
          weights: null,
        },
      ],
    } as const;
    assert.deepEqual(
      solveRanks({ ...subTolerance, start: [Int32Array.of(0)] }),
      solveRanks({ ...subTolerance, start: null }),
    );
  });
});
