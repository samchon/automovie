import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { tintHumanSclera } from "./tintHumanSclera";

test("a wider crop preserves tissue while locating each lattice cell once per axis position", () => {
  // No vessels, so the noise fields alone locate cells. A wide crop crosses
  // both ends of the repeating tile, including negative coordinates.
  const pattern = { vessels: 0, redness: 0.8 };
  for (const size of [16, 32]) {
    const scale = 9 / size;
    const larger = tintHumanSclera(size + 2, scale, 17, pattern);
    const floor = vi.spyOn(Math, "floor");
    const pow = vi.spyOn(AutoMovieGeometryMath, "pow");
    let tint: Float32Array;
    try {
      tint = tintHumanSclera(size, scale, 17, pattern);
      // Ten lattices, one wrap and one cell lookup per coordinate.
      assert.ok(floor.mock.calls.length <= 20 * size);
      // Pixel sRGB decoding uses the precomputed cubic table without per-pixel pow calls.
      assert.equal(pow.mock.calls.length, 0);
    } finally {
      floor.mockRestore();
      pow.mockRestore();
    }
    for (let y = 0; y < size; ++y) {
      const start = 3 * ((y + 1) * (size + 2) + 1);
      assert.deepEqual(tint.subarray(3 * y * size, 3 * (y + 1) * size), larger.subarray(start, start + 3 * size));
    }
  }
});

test("radial bounds preserve every annulus pixel identically while skipping interior and exterior corners", () => {
  const size = 64;
  const equator = 2.05;
  const scale = equator / (0.45 * size);
  const pattern = { vessels: 6, redness: 0.8 };
  const full = tintHumanSclera(size, scale, 23, pattern);
  const minR = 1 - 2 * scale;
  const maxR = equator * (1 + 1e-6);
  const bounded = tintHumanSclera(size, scale, 23, pattern, [minR, maxR]);
  const half = size / 2;
  let checked = 0;
  let skipped = 0;
  for (let y = 0; y < size; ++y) {
    const dy = y + 0.5 - half;
    for (let x = 0; x < size; ++x) {
      const dx = x + 0.5 - half;
      const r = scale * Math.sqrt(dx * dx + dy * dy);
      const o = 3 * (y * size + x);
      if (r >= minR && r <= maxR) {
        ++checked;
        assert.equal(bounded[o], full[o]);
        assert.equal(bounded[o + 1], full[o + 1]);
        assert.equal(bounded[o + 2], full[o + 2]);
      } else if (bounded[o] === 0 && bounded[o + 1] === 0 && bounded[o + 2] === 0) {
        ++skipped;
      }
    }
  }
  assert.ok(checked > 0);
  assert.ok(skipped > 0.35 * size * size, `expected >35% pixels skipped, got ${skipped}/${size * size}`);
});
