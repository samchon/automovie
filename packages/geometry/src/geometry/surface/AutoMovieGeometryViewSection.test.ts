import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieQuarters } from "../construction/IAutoMovieQuarters";
import type { IAutoMovieViewSection } from "../loft/IAutoMovieViewSection";
import { AutoMovieGeometryViewSection } from "./AutoMovieGeometryViewSection";

describe("AutoMovieGeometryViewSection", (): void => {
  test("verifies curvatures, bare, of, radius, length, measure, range and solve across scales and refusals", (): void => {
    const ellipse: number = AutoMovieGeometryViewSection.ELLIPSE;
    const shoulders: IAutoMovieQuarters<number> = [ellipse, ellipse, ellipse, ellipse];

    for (const scale of [0.1, 1, 10]) {
      const a: number = 40 * scale;
      const b: number = 30 * scale;
      const box: IAutoMovieViewSection.IBox = { extents: [a, b, a, b] };

      const k = AutoMovieGeometryViewSection.curvatures(box, shoulders);
      assert.equal(k.length, 4);
      assert.ok(k.every((v: number): boolean => Number.isFinite(v) && v > 0));

      const bare = AutoMovieGeometryViewSection.bare(box, shoulders);
      assert.equal(bare.girth, 0);
      assert.deepEqual(bare.diagonals, [0, 0, 0, 0]);

      const full = AutoMovieGeometryViewSection.of(box, shoulders);
      assert.ok(full.girth > 0);
      assert.ok(full.diagonals.every((d: number): boolean => d > 0));

      const r0 = AutoMovieGeometryViewSection.radius(full, 0);
      const rHalfPi = AutoMovieGeometryViewSection.radius(full, Math.PI / 2);
      assert.ok(Math.abs(r0[0] - a) <= 1e-9 * scale);
      assert.ok(Math.abs(rHalfPi[0] - b) <= 1e-9 * scale);

      const len = AutoMovieGeometryViewSection.length(full);
      assert.ok(len !== null && Math.abs(len - full.girth) <= 1e-6 * scale);
      const scaledLen = AutoMovieGeometryViewSection.length(full, [2, 2]);
      assert.ok(scaledLen !== null && Math.abs(scaledLen - 2 * len) <= 1e-5 * scale);
      assert.equal(AutoMovieGeometryViewSection.length(full, [0, 1]), null);

      const measured = AutoMovieGeometryViewSection.measure(full, { x: 1, z: 1 });
      assert.equal(measured.success, true);
      if (measured.success)
        assert.ok(Math.abs(measured.value.lengthMm - len) <= 1e-5 * scale);
      const badMeasure = AutoMovieGeometryViewSection.measure(full, { x: 0, z: 1 });
      assert.equal(badMeasure.success, false);

      const reach = AutoMovieGeometryViewSection.range(box);
      assert.ok(reach !== null && reach.girth[0] < reach.girth[1]);

      const targetGirth: number = 0.5 * (reach.girth[0] + reach.girth[1]);
      const solved = AutoMovieGeometryViewSection.solve("test", box, targetGirth);
      assert.equal(solved.diagnostics.length, 0);
      assert.ok(
        solved.section !== null &&
          Math.abs(solved.section.girth - targetGirth) <= 1e-5 * scale,
      );

      const outOfReach = AutoMovieGeometryViewSection.solve("test", box, reach.girth[1] * 2);
      assert.ok(outOfReach.diagnostics.length > 0);
    }

    // No-value / faulted section refusals
    const badBox: IAutoMovieViewSection.IBox = { extents: [-1, 10, 10, 10] };
    const faulted = AutoMovieGeometryViewSection.of(badBox, shoulders);
    assert.equal(AutoMovieGeometryViewSection.length(faulted), null);
    assert.throws(() => AutoMovieGeometryViewSection.radius(faulted, 0));
    assert.equal(AutoMovieGeometryViewSection.range(badBox), null);
    const badSolved = AutoMovieGeometryViewSection.solve("test", badBox, 50);
    assert.equal(badSolved.section, null);
    assert.ok(badSolved.diagnostics.length > 0);
  });
});
