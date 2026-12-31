import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSweepSectionSketch } from "@automovie/interface";

import { parameterizeSweepSection } from "./parameterizeSweepSection";
import { prepareSketchSection } from "./prepareSketchSection";

function conicRing(segments: number): {
  readonly section: IAutoMovieSweepSectionSketch;
  readonly reads: () => number;
} {
  let weightReads: number = 0;
  const rawSegments: IAutoMovieSweepSectionSketch.ISegment[] = [];
  for (let i: number = 0; i < segments; ++i) {
    const a0: number = (2 * Math.PI * i) / segments;
    const a1: number = (2 * Math.PI * ((i + 1) % segments)) / segments;
    const mid: number = (2 * Math.PI * (i + 0.5)) / segments;
    const half: number = Math.PI / segments;
    const sec: number = 1 / Math.cos(half);
    const weight: number = Math.cos(half);
    const seg: IAutoMovieSweepSectionSketch.ISegment = {
      kind: "conic",
      p0: { x: Math.cos(a0), y: Math.sin(a0) },
      p1: { x: sec * Math.cos(mid), y: sec * Math.sin(mid) },
      p2: { x: Math.cos(a1), y: Math.sin(a1) },
      get weight(): number {
        ++weightReads;
        return weight;
      },
    };
    rawSegments.push(seg);
  }
  return {
    section: { type: "sketch", segments: rawSegments, parameterization: "arcLength" },
    reads: () => weightReads,
  };
}

describe("prepareSketchSection", () => {
  test("shares conic evaluation between point and derivative and skips derivative for point-only parameterization", () => {
    const { section, reads } = conicRing(64);
    const prepared = prepareSketchSection(section);
    // Setup reads each weight for its check and hands the value to the quadrature.
    const afterSetup: number = reads();
    assert.ok(
      Math.abs(prepared.length - 2 * Math.PI) < 1e-6,
      `circumference ${prepared.length}`,
    );
    for (let k: number = 0; k < 16; ++k) {
      const v: number = (k + 0.37) / 16;
      const s = prepared.sample(v);
      const r: number = Math.hypot(s.x, s.y);
      assert.ok(Math.abs(r - 1) < 1e-10, `radius ${r}`);
      // Tangent to unit circle is perpendicular to radial vector and matches centered finite difference.
      assert.ok(Math.abs(s.x * s.dx + s.y * s.dy) < 1e-8);
      const h: number = 1e-7;
      const before = prepared.sample(v - h);
      const after = prepared.sample(v + h);
      assert.ok(Math.abs((after.x - before.x) / (2 * h) - s.dx) < 1e-5);
      assert.ok(Math.abs((after.y - before.y) / (2 * h) - s.dy) < 1e-5);
    }
    const afterSamples: number = reads();
    // Two reads per conic leave room for another setup. A read at each quadrature node would
    // take at least eight per conic, and four reads per sample 192 for these 48.
    assert.ok(
      afterSetup <= 2 * 64,
      `expected <= 128 weight reads during setup of 64 conics, got ${afterSetup}`,
    );
    assert.ok(
      afterSamples - afterSetup <= 60,
      `expected <= 60 weight reads for 48 conic samples, got ${afterSamples - afterSetup}`,
    );

    // Point-only parameterization via parameterizeSweepSection must also avoid derivative work.
    const { section: section2, reads: reads2 } = conicRing(32);
    const parameterized = parameterizeSweepSection(section2);
    const setup2: number = reads2();
    for (let k: number = 0; k < 16; ++k) {
      const p = parameterized.point((k + 0.25) / 16);
      assert.ok(Math.abs(Math.hypot(p.x, p.y) - 1) < 1e-10);
    }
    assert.ok(
      reads2() - setup2 <= 20,
      `expected <= 20 weight reads for 16 point-only samples, got ${reads2() - setup2}`,
    );
  });
});
