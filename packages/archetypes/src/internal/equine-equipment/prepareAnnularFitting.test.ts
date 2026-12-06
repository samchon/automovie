import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import { prepareAnnularFitting } from "./prepareAnnularFitting";

import { ANNULAR_FITTING_SEGMENTS } from "./ANNULAR_FITTING_SEGMENTS";

describe("prepareAnnularFitting", (): void => {
  const cells: readonly AutoMovieArchetypeConvexCell.ICell[] =
    prepareAnnularFitting(0.02, 0.03, 0.01);
  const angle: number = (2 * Math.PI) / ANNULAR_FITTING_SEGMENTS;

  test("rings the axis with one wall segment per step, each centred on its own direction", (): void => {
    assert.equal(cells.length, ANNULAR_FITTING_SEGMENTS);
    for (const [i, cell] of cells.entries()) {
      assert.ok(Math.abs(cell.centroid.y) < 1e-15);
      const turn: number = Math.atan2(cell.centroid.z, cell.centroid.x);
      const off: number = Math.abs(
        ((turn - i * angle + 3 * Math.PI) % (2 * Math.PI)) - Math.PI,
      );
      assert.ok(off < 1e-12, `cell ${i} is turned ${off} off its direction`);
    }
  });

  test("bounds each segment by walls tangent to the inner and outer radii", (): void => {
    // A regular polygon of apothem r has r² tan(angle / 2) per segment, so a
    // segment between the walls holds the difference across the width.
    const volume: number =
      (0.03 * 0.03 - 0.02 * 0.02) * Math.tan(angle / 2) * 0.01;
    for (const cell of cells)
      assert.ok(Math.abs(cell.volume / volume - 1) < 1e-12);
  });

  test("spans the width about the axis's middle", (): void => {
    for (const cell of cells)
      for (const point of cell.points)
        assert.equal(Math.abs(point.y), 0.005);
  });
});
