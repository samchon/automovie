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
    let tint: Float32Array;
    try {
      tint = tintHumanSclera(size, scale, 17, pattern);
      // Ten lattices, one wrap and one cell lookup per coordinate.
      assert.ok(floor.mock.calls.length <= 20 * size);
    } finally {
      floor.mockRestore();
    }
    for (let y = 0; y < size; ++y) {
      const start = 3 * ((y + 1) * (size + 2) + 1);
      assert.deepEqual(tint.subarray(3 * y * size, 3 * (y + 1) * size), larger.subarray(start, start + 3 * size));
    }
  }
});
