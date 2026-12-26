import type { AutoMovieVector2Tuple, IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryPlanarArea } from "./AutoMovieGeometryPlanarArea";

describe("AutoMovieGeometryPlanarArea", (): void => {
  test("measures signed polygon area and doubled area across scales, windings, offsets and degenerate rings", (): void => {
    for (const scale of [1e-3, 1, 1e3]) {
      const ox: number = 50 * scale;
      const oy: number = -30 * scale;
      const w: number = 3 * scale;
      const h: number = 2 * scale;
      const ccw: readonly IAutoMovieVector2[] = [
        { x: ox, y: oy },
        { x: ox + w, y: oy },
        { x: ox + w, y: oy + h },
        { x: ox, y: oy + h },
      ];
      const cw: readonly IAutoMovieVector2[] = [...ccw].reverse();
      const tuples: readonly AutoMovieVector2Tuple[] = ccw.map(
        (p: IAutoMovieVector2): AutoMovieVector2Tuple => [p.x, p.y],
      );
      const expected: number = w * h;
      const tol: number = 1e-11 * expected;

      assert.ok(Math.abs(AutoMovieGeometryPlanarArea.measure(ccw) - expected) <= tol);
      assert.ok(Math.abs(AutoMovieGeometryPlanarArea.measure(cw) + expected) <= tol);
      assert.ok(Math.abs(AutoMovieGeometryPlanarArea.measureDoubled(ccw) - 2 * expected) <= 2 * tol);
      assert.ok(Math.abs(AutoMovieGeometryPlanarArea.measureTuples(tuples) - expected) <= tol);
      assert.ok(Math.abs(AutoMovieGeometryPlanarArea.measureTuples([...tuples].reverse()) + expected) <= tol);
    }

    // Fewer than three corners give zero.
    assert.equal(AutoMovieGeometryPlanarArea.measure([]), 0);
    assert.equal(AutoMovieGeometryPlanarArea.measure([{ x: 1, y: 2 }, { x: 3, y: 4 }]), 0);
    assert.equal(AutoMovieGeometryPlanarArea.measureDoubled([{ x: 0, y: 0 }]), 0);
    assert.equal(AutoMovieGeometryPlanarArea.measureTuples([[0, 0], [1, 1]]), 0);

    // Overflowing area measures Infinity.
    const huge: number = 1e200;
    assert.equal(
      AutoMovieGeometryPlanarArea.measure([
        { x: 0, y: 0 },
        { x: huge, y: 0 },
        { x: 0, y: huge },
      ]),
      Infinity,
    );
  });
});
