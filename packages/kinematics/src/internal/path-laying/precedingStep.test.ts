import assert from "node:assert/strict";
import { test } from "vitest";

import { carryUpright } from "./carryUpright";
import { precedingStep } from "./precedingStep";

test.each([32, 64])("locates a transported axis by halves across %i pieces in either direction", (count) => {
  const up = { x: 0, y: 1, z: 0 };
  const ahead = { x: 1, y: 0, z: 0 };
  for (const sign of [1, -1]) {
    const knots = Array.from({ length: count + 1 }, (_, i) => sign * i);
    const read = carryUpright((x) => ({
      place: { x, y: 0, z: 0 }, speed: ahead, ahead,
      bend: { x: 0, y: 0, z: 0 }, change: null,
    }), knots, up, { x: 0, y: 0, z: 1 });
    let visits = 0;
    const steps = Array.from({ length: 8 * count + 1 }, (_, i) => ({
      get at() { ++visits; return sign * i / 8; },
    }));
    for (let i = 0; i <= 16 * count; ++i) {
      const at = sign * i / 16;
      visits = 0;
      assert.equal(precedingStep(steps, sign, at), Math.floor(i / 2));
      assert.ok(visits <= Math.ceil(Math.log2(steps.length)), String(visits));
      const u = i / (16 * count);
      const angle = Math.PI / 2 * u * u * (3 - 2 * u);
      const axis = read(at);
      assert.ok(Math.abs(axis.y - Math.cos(angle)) < 1e-12);
      assert.ok(Math.abs(axis.z - Math.sin(angle)) < 1e-12);
    }
  }
});
