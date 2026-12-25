import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryViewSection } from "../surface/AutoMovieGeometryViewSection";
import { AutoMovieGeometryLoftSectionNative } from "./AutoMovieGeometryLoftSectionNative";
import type { IAutoMovieLoftViewRead } from "./IAutoMovieLoftViewRead";

describe("AutoMovieGeometryLoftSectionNative", (): void => {
  test("verifies curve, phase, radial, value, chain, point, pointGrid and jet across scales and refusals", (): void => {
    const rho: number = AutoMovieGeometryViewSection.ELLIPSE;

    for (const scale of [0.1, 1, 10]) {
      const a: number = 40 * scale;
      const b: number = 30 * scale;
      const fourQuarter: IAutoMovieLoftViewRead.IValues = {
        extents: [a, b, a, b],
        shoulders: [rho, rho, rho, rho],
      };

      const crv = AutoMovieGeometryLoftSectionNative.curve(fourQuarter);
      assert.equal(crv.success, true);
      if (crv.success) {
        const pt0 = crv.value.point(0);
        const ph0 = crv.value.phase(0);
        assert.equal(pt0.success, true);
        assert.equal(ph0.success, true);
        if (pt0.success) assert.ok(Math.abs(pt0.value[0] - a) <= 1e-9 * scale);
        if (ph0.success) assert.ok(Math.abs(ph0.value.p[0] - a) <= 1e-9 * scale);
      }

      const phaseReader = AutoMovieGeometryLoftSectionNative.phase(fourQuarter);
      assert.equal(phaseReader.success, true);
      if (phaseReader.success) {
        const p = phaseReader.value(Math.PI / 2);
        assert.equal(p.success, true);
        if (p.success) assert.ok(Math.abs(p.value.p[1] - b) <= 1e-9 * scale);
      }

      const radialReader = AutoMovieGeometryLoftSectionNative.radial(fourQuarter);
      assert.equal(radialReader.success, true);
      if (radialReader.success) {
        const r = radialReader.value(0);
        assert.equal(r.success, true);
        if (r.success) assert.ok(Math.abs(r.value[0] - a) <= 1e-9 * scale);
      }

      const valReader = AutoMovieGeometryLoftSectionNative.value(fourQuarter);
      assert.equal(valReader.success, true);
      if (valReader.success) {
        const v = valReader.value(Math.PI / 2);
        assert.equal(v.success, true);
        if (v.success) assert.ok(Math.abs(v.value - b) <= 1e-9 * scale);
      }

      const ptReader = AutoMovieGeometryLoftSectionNative.point(fourQuarter);
      assert.equal(ptReader.success, true);
      if (ptReader.success) {
        const p = ptReader.value(0);
        assert.equal(p.success, true);
        if (p.success) assert.ok(Math.abs(p.value[0] - a) <= 1e-9 * scale);
      }

      const grid = AutoMovieGeometryLoftSectionNative.pointGrid(fourQuarter, 16);
      assert.equal(grid.success, true);
      if (grid.success) {
        assert.ok(grid.value.bounds !== null);
        assert.ok(grid.value.bounds![0] >= a && grid.value.bounds![1] >= b);
      }

      const jetReader = AutoMovieGeometryLoftSectionNative.jet({
        extents: [[a, 1, 0], [b, 0.5, 0], [a, 1, 0], [b, 0.5, 0]],
        shoulders: [[rho, 0, 0], [rho, 0, 0], [rho, 0, 0], [rho, 0, 0]],
      });
      assert.equal(jetReader.success, true);
      if (jetReader.success) {
        const j0 = jetReader.value(0);
        assert.equal(j0.success, true);
        if (j0.success) {
          assert.ok(Math.abs(j0.value.p[0] - a) <= 1e-9 * scale);
          assert.ok(Math.abs(j0.value.s[0] - 1) <= 1e-9);
        }
      }

      // Chain branch via non-zero touch offsets
      const touched: IAutoMovieLoftViewRead.IValues = {
        extents: [a, b, a, b],
        shoulders: [rho, rho, rho, rho],
        touch: [2 * scale, 0, -2 * scale, 0],
      };
      const ch = AutoMovieGeometryLoftSectionNative.chain(touched);
      assert.equal(ch.success, true);
      if (ch.success) assert.equal(ch.value.arcs.length, 4);
    }

    // Refusals: chain without touch/split, negative extent, non-power-of-two pointGrid bounds null
    const plain: IAutoMovieLoftViewRead.IValues = {
      extents: [10, 10, 10, 10],
      shoulders: [rho, rho, rho, rho],
    };
    assert.equal(AutoMovieGeometryLoftSectionNative.chain(plain).success, false);
    const bad: IAutoMovieLoftViewRead.IValues = {
      extents: [-5, 10, 10, 10],
      shoulders: [rho, rho, rho, rho],
    };
    assert.equal(AutoMovieGeometryLoftSectionNative.curve(bad).success, false);
    assert.equal(AutoMovieGeometryLoftSectionNative.phase(bad).success, false);
    assert.equal(AutoMovieGeometryLoftSectionNative.radial(bad).success, false);
    assert.equal(AutoMovieGeometryLoftSectionNative.value(bad).success, false);
    assert.equal(AutoMovieGeometryLoftSectionNative.point(bad).success, false);
    const nonPow2 = AutoMovieGeometryLoftSectionNative.pointGrid(plain, 12);
    assert.equal(nonPow2.success, true);
    if (nonPow2.success) assert.equal(nonPow2.value.bounds, null);
  });
});
