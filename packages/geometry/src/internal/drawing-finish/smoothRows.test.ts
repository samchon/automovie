import assert from "node:assert/strict";
import { test } from "vitest";

import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { interpolateMonotone } from "../monotone-cubic/interpolateMonotone";
import type { ISectionLoop } from "./ISectionLoop";
import { smoothRows } from "./smoothRows";

test("smoothRows reuses dyadic rings and reads station coordinates once", (): void => {
  const vertexCount: number = 16;
  const plain: ISectionLoop.IRow[] = [0, 0.5, 1].map((at) => ({
    at,
    ring: Array.from({ length: vertexCount }, (_, j) => {
      // Put a strong bulge only on the last vertex so misses() scans all earlier vertices first.
      const r: number = j === vertexCount - 1 && at === 0.5 ? 0.25 : 0.1;
      const angle: number = (2 * Math.PI * j) / vertexCount;
      return { x: r * Math.cos(angle), y: r * Math.sin(angle) };
    }),
  }));
  let coordReads: number = 0;
  const tracked: ISectionLoop.IRow[] = plain.map((row) => ({
    at: row.at,
    ring: row.ring.map((p) => ({
      get x(): number {
        ++coordReads;
        return p.x;
      },
      y: p.y,
    })),
  }));
  const smoothed = smoothRows(tracked);
  const readsDuringSmooth: number = coordReads;
  assert.ok(smoothed.length > plain.length, `expected subdivision, got ${smoothed.length} rows`);
  // Every emitted point matches the monotone cubic through the original stations.
  const knots: number[] = plain.map(({ at }) => at);
  const curves = plain[0]!.ring.map((_, j) => ({
    x: interpolateMonotone({ knots, values: plain.map(({ ring }) => ring[j]!.x) }),
    y: interpolateMonotone({ knots, values: plain.map(({ ring }) => ring[j]!.y) }),
  }));
  for (const row of smoothed) {
    for (let j: number = 0; j < vertexCount; ++j) {
      assert.ok(Math.abs(row.ring[j]!.x - curves[j]!.x(row.at)) <= 1e-12);
      assert.ok(Math.abs(row.ring[j]!.y - curves[j]!.y(row.at)) <= 1e-12);
    }
  }
  // Every chord quarter stays within DRAWN_DEVIATION.
  for (let i: number = 0; i + 1 < smoothed.length; ++i) {
    const a = smoothed[i]!;
    const b = smoothed[i + 1]!;
    for (const share of [0.25, 0.5, 0.75]) {
      const at: number = a.at + (b.at - a.at) * share;
      for (let j: number = 0; j < vertexCount; ++j) {
        const dx: number = curves[j]!.x(at) - (a.ring[j]!.x + (b.ring[j]!.x - a.ring[j]!.x) * share);
        const dy: number = curves[j]!.y(at) - (a.ring[j]!.y + (b.ring[j]!.y - a.ring[j]!.y) * share);
        assert.ok(dx * dx + dy * dy <= (DRAWN_DEVIATION + 1e-12) * (DRAWN_DEVIATION + 1e-12));
      }
    }
  }
  // Old smoothRows re-read station ring[j].x on every doubling level in misses() (> 140 reads);
  // copying coordinates once into the per-vertex monotone spline tables reads ring[j].x 3*16 = 48 times.
  assert.ok(readsDuringSmooth <= 64, `expected <= 64 coordinate reads, got ${readsDuringSmooth}`);
});
