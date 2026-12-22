import { vclose } from "@automovie/config";
import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { tippingShift } from "./tippingShift";

test("a level force moves the balance by its moment over the weight, and several add up", () => {
  // A tenth of the weight of 60 kg at a metre over the floor moves it by a tenth of a metre.
  const newtons: number = 6 * Gravity.STANDARD;
  const back = { newtons: { x: 0, y: 0, z: -newtons }, point: { x: 0.4, y: 1.2, z: 3 } };
  assert.ok(vclose(tippingShift([back], 0.2, 60), { x: 0, y: 0, z: -0.1 }, 1e-12));
  const side = { newtons: { x: 2 * newtons, y: 0, z: 0 }, point: { x: 0, y: 0.7, z: 0 } };
  assert.ok(vclose(tippingShift([back, side], 0.2, 60), { x: 0.1, y: 0, z: -0.1 }, 1e-12));
  assert.deepEqual(tippingShift([], 0.2, 60), { x: 0, y: 0, z: 0 });
});
