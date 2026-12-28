import assert from "node:assert/strict";
import { test } from "vitest";

import { bindHumanBrowHairs } from "./bindHumanBrowHairs";
import { coverHumanBrow } from "./coverHumanBrow";

test("a raised ribbon on a single flat skin face retains its card and stand", () => {
  for (const sign of [1, -1]) {
    const surface = {
      positions: [0.02, 0, 0, 0.02, 0, sign * 0.03, 0.02, 0.01, 0],
      indices: [0, 1, 2],
    };
    const places = new Float64Array([
      0.002, 0.001, 0.000047, 0.002, 0.0011, 0.000047,
      0.012, 0.001, 0.000047, 0.012, 0.0011, 0.000047,
    ]);
    const support = bindHumanBrowHairs(surface, places, sign, 0.02);
    assert.equal(support.missing, 0);
    const rest = Float32Array.from(places, (_, i) =>
      i % 3 === 0 ? 0.020047 : i % 3 === 1 ? places[i]! : sign * places[i - 2]!);
    const card = coverHumanBrow(surface, rest, support, 2, sign, 0.02);
    assert.equal(card.count, 3);
    const { positions } = card.sample(surface.positions);
    for (let i = 0; i < 9; i += 3) assert.ok(Math.abs(positions[i]! - 0.020047) < 1e-9);
  }
});

test("brow card trimming matches drawn alpha coverage and omits uncovered skin triangles", () => {
  // Two triangles side by side: triangle 0 covers z in [0, 0.015], triangle 1 covers z in [0.015, 0.03].
  // All hairs sit inside triangle 0, so triangle 1 must be trimmed while triangle 0 is kept.
  const surface = {
    positions: [
      0.02, 0, 0,
      0.02, 0, 0.015,
      0.02, 0.01, 0,
      0.02, 0, 0.03,
      0.02, 0.01, 0.03,
    ],
    indices: [0, 1, 2, 1, 3, 4],
  };
  const places = new Float64Array([
    // Hair 0 (stand 0.00004)
    0.002, 0.001, 0.00004, 0.002, 0.0014, 0.00004,
    0.008, 0.001, 0.00004, 0.008, 0.0014, 0.00004,
    // Hair 1 (stand 0.00008)
    0.003, 0.002, 0.00008, 0.003, 0.0024, 0.00008,
    0.009, 0.002, 0.00008, 0.009, 0.0024, 0.00008,
  // Hair 2 (stand 0.00012), strictly inside triangle 0 (z/0.015 + y/0.01 < 1)
    0.004, 0.0025, 0.00012, 0.004, 0.0029, 0.00012,
    0.008, 0.0025, 0.00012, 0.008, 0.0029, 0.00012,
  ]);
  const support = bindHumanBrowHairs(surface, places, 1, 0.02);
  assert.equal(support.missing, 0);
  const rest = Float32Array.from(places, (_, i) =>
    i % 3 === 0 ? 0.02 + places[i + 2]! : i % 3 === 1 ? places[i]! : places[i - 2]!);
  const card = coverHumanBrow(surface, rest, support, 2, 1, 0.02);
  // All 3 layers keep triangle 0 (vertices 0, 1, 2) and omit triangle 1 (vertices 3, 4).
  assert.deepEqual(Array.from(card.vertices), [0, 1, 2]);
  assert.equal(card.indices.length, 9);
  const picture = card.draw(new Float32Array([0.8, 0.2, 0.1, 0.8, 0.2, 0.1, 0.8, 0.2, 0.1]));
  let covered = 0;
  let empty = 0;
  for (let at = 0; at < picture.shade.length; at += 4) {
    if (picture.shade[at + 3]! > 0) ++covered;
    else ++empty;
  }
  assert.ok(covered > 0 && empty > 0);
  // Empty texels fill with the precomputed mean sRGB shade (no black fade).
  assert.ok(picture.shade[0]! > picture.shade[1]! && picture.shade[1]! > picture.shade[2]!);
});
