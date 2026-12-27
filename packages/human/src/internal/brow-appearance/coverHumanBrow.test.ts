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
