import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { circleSides } from "../primitive-tessellation/circleSides";

test("measures a mug from its profile with the existing ring reader", () => {
  assert.equal(circleSides(0.04, 0.0001), 45);
  const profile = [
    { x: 0, y: 0 }, { x: 0.04, y: 0 }, { x: 0.04, y: 0.095 },
    { x: 0.036, y: 0.095 }, { x: 0.036, y: 0.005 }, { x: 0, y: 0.005 },
  ];
  const read = () => AutoMovieGeometryModel.buildForms({
    shape: { type: "ring", profile }, physical: true,
  });
  const good = read();
  assert.ok(good.success);
  const volume = good.value.reduce((sum, form) => sum + form.volume, 0);
  const expected = Math.PI * (40 * 40 * 95 - 36 * 36 * 90) / 1e9;
  assert.ok(Math.abs(volume - expected) <= expected * 1e-12, JSON.stringify({ volume, expected }));
  profile[0]!.x = -0.001;
  const bad = read();
  assert.ok(!bad.success && bad.value?.length);
  assert.ok(bad.errors.some((error) => error.segments.includes("profile")));
  profile[0]!.x = 0;
  const restored = read();
  assert.ok(restored.success);
  assert.equal(restored.value.reduce((sum, form) => sum + form.volume, 0), volume);
});
