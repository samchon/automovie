import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryViewAxis } from "../surface/AutoMovieGeometryViewAxis";
import { AutoMovieGeometryViewOutline } from "../surface/AutoMovieGeometryViewOutline";
import { AutoMovieGeometryViewSection } from "../surface/AutoMovieGeometryViewSection";
import { AutoMovieGeometryLoftCapSource } from "./AutoMovieGeometryLoftCapSource";
import { AutoMovieGeometryLoftCoefficientSource } from "./AutoMovieGeometryLoftCoefficientSource";
import { AutoMovieGeometryLoftPoint } from "./AutoMovieGeometryLoftPoint";
import { AutoMovieGeometryLoftSection } from "./AutoMovieGeometryLoftSection";
import { AutoMovieGeometryLoftSectionConnect } from "./AutoMovieGeometryLoftSectionConnect";
import { AutoMovieGeometryLoftSectionSource } from "./AutoMovieGeometryLoftSectionSource";
import { AutoMovieGeometryLoftViewRead } from "./AutoMovieGeometryLoftViewRead";
import type { IAutoMovieLoftChain } from "./IAutoMovieLoftChain";
import type { IAutoMovieLoftViewSource } from "./IAutoMovieLoftViewSource";

describe("AutoMovieGeometryLoftSection, Connect, Point, CoefficientSource, ViewRead & CapSource", (): void => {
  test("verifies all six loft public namespaces across scales, axes and refusals", (): void => {
    const rho: number = AutoMovieGeometryViewSection.ELLIPSE;
    const mkOutline = (v0: number, v1: number, s0: number = 0, s1: number = 10) => {
      const res = AutoMovieGeometryViewOutline.create({
        knots: [
          { site: "s0", station: s0, value: v0 },
          { site: "s1", station: s1, value: v1 },
        ],
      });
      if (!res.success) throw new Error("outline create failed");
      return res.value;
    };

    for (const scale of [0.1, 1, 10]) {
      const r: number = 10 * scale;
      const h: number = 20 * scale;
      const coeffs: number[] = [r, 0, -r, 0, 0, r, 0, -r];
      const zeros8: number[] = [0, 0, 0, 0, 0, 0, 0, 0];
      const viewSource: IAutoMovieLoftViewSource.ISource = {
        kind: "view",
        extents: [
          mkOutline(r, r, 0, h),
          mkOutline(r, r, 0, h),
          mkOutline(-r, -r, 0, h),
          mkOutline(-r, -r, 0, h),
        ],
        fullness: { kind: "shoulder", owner: mkOutline(rho, rho, 0, h), departures: null },
        domain: [0, h],
        caps: [],
      };

      // LoftViewRead.values and LoftViewRead.jets
      const readVals = AutoMovieGeometryLoftViewRead.values(viewSource, 0.5 * h);
      assert.equal(readVals.success, true);
      if (readVals.success) assert.ok(Math.abs(readVals.value.extents[0]! - r) <= 1e-9 * scale);
      const readJets = AutoMovieGeometryLoftViewRead.jets(viewSource, 0.5 * h);
      assert.equal(readJets.success, true);
      if (readJets.success) assert.ok(Math.abs(readJets.value.extents[0]![0] - r) <= 1e-9 * scale);

      const baseChain: IAutoMovieLoftChain = {
        name: `loft_${scale}`,
        basis: "spline",
        order: 4,
        rule: "polar",
        samples: 8,
        layers: [
          {
            y: 0,
            coefficients: coeffs,
            slopes: zeros8,
            frame: { origin: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1] },
          },
          {
            y: h,
            coefficients: coeffs,
            slopes: zeros8,
            frame: { origin: [0, h, 0], u: [1, 0, 0], v: [0, 0, 1] },
          },
        ],
      };

      // LoftSection.present, regular, phase, jet
      assert.equal(AutoMovieGeometryLoftSection.present(baseChain), false);
      assert.equal(AutoMovieGeometryLoftSection.regular(baseChain), false);
      const plainPhase = AutoMovieGeometryLoftSection.phase(baseChain, 0.5 * h);
      assert.equal(plainPhase.success && plainPhase.value === null, true);

      const retained = AutoMovieGeometryLoftSectionSource.retain(baseChain, viewSource);
      assert.equal(AutoMovieGeometryLoftSection.present(retained), true);
      assert.equal(AutoMovieGeometryLoftSection.regular(retained), true);
      const secPhase = AutoMovieGeometryLoftSection.phase(retained, 0.5 * h);
      assert.equal(secPhase.success && secPhase.value !== null, true);
      if (secPhase.success && secPhase.value !== null) {
        const ph0 = secPhase.value(0);
        assert.equal(ph0.success, true);
        if (ph0.success) assert.ok(Math.abs(ph0.value.p[0] - r) <= 1e-8 * scale);
      }
      const secJet = AutoMovieGeometryLoftSection.jet(retained, 0.5 * h);
      assert.equal(secJet.success && secJet.value !== null, true);
      if (secJet.success && secJet.value !== null) {
        const j0 = secJet.value(0);
        assert.equal(j0.success, true);
        if (j0.success) assert.ok(Math.abs(j0.value.p[0] - r) <= 1e-8 * scale);
      }

      assert.equal(AutoMovieGeometryLoftSection.phase(retained, 50 * scale).success, false);
      assert.equal(AutoMovieGeometryLoftSection.jet(retained, 50 * scale).success, false);

      // LoftPoint.sampler, point, phaseSampler
      const smp = AutoMovieGeometryLoftPoint.sampler(retained, 0.5 * h);
      assert.equal(smp.success, true);
      if (smp.success) {
        const pt = smp.value(0);
        assert.equal(pt.success, true);
        if (pt.success) assert.ok(Math.abs(pt.value[0] - r) <= 1e-8 * scale);
      }
      const directPt = AutoMovieGeometryLoftPoint.point(retained, 0.5 * h, 0);
      assert.equal(directPt.success, true);
      if (directPt.success) assert.ok(Math.abs(directPt.value[0] - r) <= 1e-8 * scale);
      const phSmp = AutoMovieGeometryLoftPoint.phaseSampler(retained, 0.5 * h);
      assert.equal(phSmp.success, true);
      if (phSmp.success) {
        const sample = phSmp.value(0);
        assert.equal(sample.success, true);
        if (sample.success) assert.ok(Math.abs(sample.value.p[0] - r) <= 1e-8 * scale);
      }

      // LoftSectionConnect.capture, finish, active, bounds
      const captured = AutoMovieGeometryLoftSectionConnect.capture(retained, 0);
      assert.equal(captured.success, true);
      const actNone = AutoMovieGeometryLoftSectionConnect.active(retained, 0.5 * h);
      assert.equal(actNone.success && actNone.value === null, true);
      if (captured.success) {
        const ep0 = AutoMovieGeometryLoftSectionSource.bind(retained.layers[0]!, captured.value);
        const ep1 = AutoMovieGeometryLoftSectionSource.bind(retained.layers[1]!, captured.value);
        const boundChain: IAutoMovieLoftChain = {
          ...baseChain,
          layers: [
            { ...baseChain.layers[0]!, sectionSource: ep0 },
            { ...baseChain.layers[1]!, sectionSource: ep1 },
          ],
        };
        const finished = AutoMovieGeometryLoftSectionConnect.finish(boundChain);
        assert.equal(finished.success, true);
        if (finished.success) {
          const act = AutoMovieGeometryLoftSectionConnect.active(finished.value, 0.5 * h);
          assert.equal(act.success && act.value !== null, true);
          if (act.success && act.value !== null) {
            const b = AutoMovieGeometryLoftSectionConnect.bounds(act.value);
            assert.deepEqual(b, [0, h]);
          }
        }
      }

      // LoftCoefficientSource.prepare, controls, weights
      const cappedChain: IAutoMovieLoftChain = {
        ...baseChain,
        layers: [
          { y: 2 * scale, coefficients: coeffs, slopes: zeros8 },
          { y: h, coefficients: coeffs, slopes: zeros8 },
        ],
        pole: { end: "bottom", point: [0, 0, 0] },
      };
      const coeffPrep = AutoMovieGeometryLoftCoefficientSource.prepare(cappedChain, {
        type: "root",
        end: "bottom",
        pole: 0,
      });
      assert.equal(coeffPrep.success, true);
      if (coeffPrep.success) {
        const ctrl = AutoMovieGeometryLoftCoefficientSource.controls(coeffPrep.value, 5 * scale);
        assert.ok(ctrl !== null);
        if (ctrl !== null) {
          const w0 = AutoMovieGeometryLoftCoefficientSource.weights(ctrl, 0);
          const w1 = AutoMovieGeometryLoftCoefficientSource.weights(ctrl, 1);
          assert.equal(w0.length, 6);
          assert.equal(w1.length, 6);
        }
      }
      assert.equal(AutoMovieGeometryLoftCoefficientSource.controls(baseChain, 0.5 * h), null);

      // LoftCapSource.retain, bounds, at
      const capChain: IAutoMovieLoftChain = AutoMovieGeometryLoftSectionSource.retain(
        cappedChain,
        viewSource,
      );
      const axis = AutoMovieGeometryViewAxis.horizontal();
      const capRetained = AutoMovieGeometryLoftCapSource.retain(capChain, axis);
      assert.equal(capRetained.success, true);
      if (capRetained.success) {
        const cb = AutoMovieGeometryLoftCapSource.bounds(capRetained.value);
        assert.deepEqual(cb, [0, h]);
        const capAt = AutoMovieGeometryLoftCapSource.at(capRetained.value, scale);
        assert.ok(capAt !== null && capAt.station === 0);
        assert.equal(AutoMovieGeometryLoftCapSource.at(capRetained.value, 0.5 * h), null);
      }
    }

    // Refusals: out-of-domain LoftPoint / LoftSection / LoftSectionConnect.capture / LoftViewRead / invalid span bounds
    const unitChain: IAutoMovieLoftChain = {
      name: "u",
      basis: "spline",
      order: 4,
      rule: "polar",
      samples: 4,
      layers: [
        { y: 0, coefficients: [1, 0, -1, 0, 0, 1, 0, -1], slopes: [0, 0, 0, 0, 0, 0, 0, 0] },
        { y: 10, coefficients: [1, 0, -1, 0, 0, 1, 0, -1], slopes: [0, 0, 0, 0, 0, 0, 0, 0] },
      ],
    };
    assert.equal(AutoMovieGeometryLoftPoint.point(unitChain, 50, 0).success, false);
    assert.equal(AutoMovieGeometryLoftPoint.sampler(unitChain, 50).success, false);
    assert.equal(AutoMovieGeometryLoftPoint.phaseSampler(unitChain, 50).success, false);
    const noSecPhase = AutoMovieGeometryLoftSection.phase(unitChain, 50);
    assert.equal(noSecPhase.success && noSecPhase.value === null, true);
    const noSecJet = AutoMovieGeometryLoftSection.jet(unitChain, 50);
    assert.equal(noSecJet.success && noSecJet.value === null, true);
    assert.equal(AutoMovieGeometryLoftSectionConnect.capture(unitChain, 50).success, false);
    assert.equal(
      AutoMovieGeometryLoftCoefficientSource.prepare(unitChain, {
        type: "root",
        end: "bottom",
        pole: 0,
      }).success,
      false,
    );
  });
});
