import assert from "node:assert/strict";
import { test } from "vitest";

import { axis } from "../rigid-transforms/transform";
import { extrusionEdge } from "./extrusionEdge";

test("closing edge keeps the authored tangent and flips the normal rule with winding", (): void => {
  const ring = [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 4 }, { x: 0, y: 4 }];
  const down = extrusionEdge(ring, { edge: 3, at: 0.25 });
  const up = extrusionEdge([...ring].reverse(), { edge: 3, at: 0.75 });
  for (const frame of [down, up]) {
    assert.deepEqual(frame.translation, { x: 0, y: 3, z: 0 });
    assert.ok(Math.abs(axis(frame, "x").y - (frame === down ? -1 : 1)) < 1e-14);
    assert.ok(Math.abs(axis(frame, "y").x + 1) < 1e-14);
  }
  assert.throws(() => extrusionEdge([ring[0]!, ...ring], { edge: 0, at: 0 }), /Zero length/);
  assert.throws(() => extrusionEdge([{
    center: ring[0]!, radii: { x: 1, y: 1 }, from: 90, to: 180, segments: 4,
  }, ...ring], { edge: 0, at: 0 }), /straight/);
  assert.throws(() => extrusionEdge(ring, { edge: 4, at: 0 }), /existing/);
});
