import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { gram } from "./gram";

describe("gram", () => {
  test("reads each selected entry once when a wide contact row is sparse", (): void => {
    let reads: number = 0;
    const row: readonly number[] = [0, 0, 3, 0, 0, 0, 0, -4];
    const counted: number[] = [];
    for (const [i, value] of row.entries())
      Object.defineProperty(counted, i, {
        get: (): number => {
          ++reads;
          return value;
        },
      });
    const result: number[][] = gram([counted], [7, 3, 2, 1]);
    // The active columns are -4 and 3. Their outer product is symmetric.
    assert.deepEqual(result, [
      [16, 0, -12, 0],
      [0, 0, 0, 0],
      [-12, 0, 9, 0],
      [0, 0, 0, 0],
    ]);
    assert.equal(reads, 4);
  });

  test("is JᵀJ over the selected columns", () => {
    const J = [
      [1, 2, 3],
      [4, 5, 6],
    ];
    // Columns 0 and 2: (1, 4) and (3, 6).
    assert.deepEqual(gram(J, [0, 2]), [
      [17, 27],
      [27, 45],
    ]);
  });
});
