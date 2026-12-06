import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { weldCells } from "./weldCells";

describe("weldCells", () => {
  test("gives vertices sharing a rounded lattice cell one id in first-seen order", () => {
    // Weld 10 cells per unit: 0.04 rounds to cell 0, 0.06 to cell 1.
    const positions: number[] = [0, 0, 0, 0.04, 0, 0, 0.06, 0, 0, 0, 0.04, -0.04, 0.1, 0, 0];
    assert.deepEqual([...weldCells(positions, 5, 10)], [0, 0, 1, 0, 1]);
  });

  test("keeps distinct cells apart even when axis ordinals coincide in another order", () => {
    // (1, 2, 0) and (2, 1, 0) share no cell though they use the same ordinals.
    assert.deepEqual([...weldCells([1, 2, 0, 2, 1, 0, 1, 2, 0], 3, 1)], [0, 1, 0]);
  });

  test("refuses a coordinate whose lattice index overflows", () => {
    assert.throws(() => weldCells([Number.MAX_VALUE, 0, 0], 1, 10), /vertex 0 has no lattice cell/);
  });
});
