import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { HUMAN_EYE_PATTERN } from "./HUMAN_EYE_PATTERN";
import { HUMAN_GLOBE_FRONT } from "./HUMAN_GLOBE_FRONT";
import { HUMAN_IRIS_PALETTE } from "./HUMAN_IRIS_PALETTE";
import { bakeHumanIris } from "./bakeHumanIris";
import { encodeHumanSrgb } from "./encodeHumanSrgb";
import { sampleHumanSclera } from "./sampleHumanSclera";

test("each exposed eye pixel reads its own tissue without allocating a view", () => {
  const look = { seed: 17, palette: HUMAN_IRIS_PALETTE.blue, pattern: HUMAN_EYE_PATTERN };
  const globe = { radial: 12, limbusRadius: 6, pupilRadius: 2 };
  const white = [0.94, 0.94, 0.95] as const;
  const size = 32;
  const scale = 2 / (HUMAN_GLOBE_FRONT * size);
  const tint = Float32Array.from({ length: 3 * size * size }, (_, i) => 0.5 + (i % 23) / 24);
  const views = vi.spyOn(tint, "subarray");
  let pixels: Uint8Array;
  try {
    pixels = bakeHumanIris(look, white, size, globe, tint);
    assert.equal(views.mock.calls.length, 0);
  } finally {
    views.mockRestore();
  }
  const expected: [number, number, number] = [0, 0, 0];
  for (let y = 0; y < size; ++y)
    for (let x = 0; x < size; ++x) {
      const dx = (x + 0.5 - size / 2) * scale;
      const dy = (y + 0.5 - size / 2) * scale;
      if (dx * dx + dy * dy < (1 + scale) * (1 + scale)) continue;
      const at = 3 * (y * size + x);
      sampleHumanSclera(dx, dy, 2, white, tint.subarray(at, at + 3), expected);
      assert.deepEqual([...pixels.subarray(at, at + 3)], expected.map(encodeHumanSrgb));
    }
});
