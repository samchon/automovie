import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { assignMinimumCost } from "./assignMinimumCost";

/** The least total over every injective row-to-column choice, by enumeration. */
function bruteForce(cost: readonly (readonly number[])[]): number {
  let best: number = Infinity;
  const used: boolean[] = new Array<boolean>(cost[0]!.length).fill(false);
  const visit = (row: number, total: number): void => {
    if (row === cost.length) {
      best = Math.min(best, total);
      return;
    }
    for (let column: number = 0; column < used.length; column++)
      if (!used[column]) {
        used[column] = true;
        visit(row + 1, total + cost[row]![column]!);
        used[column] = false;
      }
  };
  visit(0, 0);
  return best;
}

describe("assignMinimumCost", () => {
  const total = (cost: readonly (readonly number[])[], columns: number[]): number =>
    columns.reduce((sum: number, column: number, row: number): number => sum + cost[row]![column]!, 0);

  test("reaches the enumerated minimum on square and wide tables", () => {
    const tables: number[][][] = [
      [[4, 1, 3], [2, 0, 5], [3, 2, 2]],
      [[7, 3, 9, 1], [2, 8, 4, 6]],
      [[-1, 5, 2, 0], [3, -4, 1, 2], [0, 2, -3, 7], [5, 1, 4, -2]],
    ];
    for (const cost of tables) {
      const columns: number[] = assignMinimumCost(cost);
      assert.equal(new Set(columns).size, cost.length);
      assert.equal(total(cost, columns), bruteForce(cost));
    }
  });

  test("assigns the classic example's unique optimum", () => {
    // Rows 0, 1, 2 take columns 1, 0, 2 for 1 + 2 + 2 = 5.
    assert.deepEqual(assignMinimumCost([[4, 1, 3], [2, 0, 5], [3, 2, 2]]), [1, 0, 2]);
  });

  test("gives a wide table's rows their cheapest distinct columns", () => {
    // Row 1 doubles row 0, so row 1 takes the cheapest column and row 0 the next.
    assert.deepEqual(assignMinimumCost([[1, 2, 3], [2, 4, 6]]), [1, 0]);
  });

  test("returns nothing for no rows and refuses tall or ragged tables", () => {
    assert.deepEqual(assignMinimumCost([]), []);
    assert.throws(() => assignMinimumCost([[1], [2]]), /cannot take distinct columns/);
    assert.throws(() => assignMinimumCost([[1, 2], [3]]));
    assert.throws(() => assignMinimumCost([[1, 2, 3], [4, 5]]), /row 1 has 2 columns, 3 expected/);
  });

  test("throws when reduced costs overflow", () => {
    assert.throws(() => assignMinimumCost([[Number.MAX_VALUE, -Number.MAX_VALUE], [-Number.MAX_VALUE, Number.MAX_VALUE]]), /overflow/);
  });
});
