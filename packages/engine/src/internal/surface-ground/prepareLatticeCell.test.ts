import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareLatticeCell } from "./prepareLatticeCell";

describe("prepareLatticeCell", () => {
  test("reads the cell and the fraction across it", () => {
    const cell = prepareLatticeCell(1, 0.5, 5);
    assert.deepEqual(cell(1.75), { index: 1, fraction: 0.5 });
    assert.deepEqual(cell(1), { index: 0, fraction: 0 });
    // The last knot lies at the end of the last cell.
    assert.deepEqual(cell(3), { index: 3, fraction: 1 });
  });

  test("clamps outside the lattice to its end cells", () => {
    const cell = prepareLatticeCell(1, 0.5, 5);
    assert.deepEqual(cell(-4), { index: 0, fraction: 0 });
    assert.deepEqual(cell(9), { index: 3, fraction: 1 });
  });

  test("reads one sample and a collapsed lattice by the nominal coordinate", () => {
    assert.deepEqual(prepareLatticeCell(1, 0.5, 1)(7), { index: 0, fraction: 0 });
    // 1e17 + 1 rounds to 1e17, so every cell collapses; 1e17 + 32 is 32 cells on.
    assert.deepEqual(prepareLatticeCell(1e17, 1, 4)(1e17 + 32), { index: 2, fraction: 1 });
  });

  test("searches the sampled knots when rounding moves the point out of the nominal cell", () => {
    // The point reads as knot 3 nominally, but the sampled knot 3 lies one
    // rounding above it, so the point belongs to the end of cell 2.
    const origin: number = 32 / 97;
    const spacing: number = 51 / 89;
    const point: number = 2.048998030812;
    assert.equal((point - origin) / spacing, 3);
    assert.ok(origin + 3 * spacing > point);
    const { index, fraction } = prepareLatticeCell(origin, spacing, 6)(point);
    assert.equal(index, 2);
    assert.ok(fraction < 1 && fraction > 1 - 1e-12);
  });
});
