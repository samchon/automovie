import type { IAutoMovieModel } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { locateFurnishingRect } from "./locateFurnishingRect";

const MODEL: IAutoMovieModel = {
  id: "desk",
  name: null,
  origin: "generated",
  parts: [],
  skeleton: null,
  body: null,
  materials: [],
  asset: null,
};
// A 2 m by 1 m desk whose rest box reaches 0.05 m below its origin.
const BOUNDS = { min: { x: -1, y: -0.05, z: -0.5 }, max: { x: 1, y: 0.75, z: 0.5 } };

function near<K extends string>(actual: Readonly<Record<K, number>>, expected: Readonly<Record<K, number>>): void {
  for (const key in expected)
    assert.ok(Math.abs(actual[key] - expected[key]) <= 1e-12, `${key}: ${actual[key]} is not ${expected[key]}`);
}

test("stands a model on the floor at its origin and heading, its turned box on the room's XZ", (): void => {
  const placed = locateFurnishingRect(MODEL, BOUNDS, 3, 2, 90);
  assert.equal(placed.model, MODEL);
  assert.equal(placed.y, 0.05);
  assert.deepEqual([placed.x, placed.z], [3, 2]);
  // A quarter turn lays the 2 m length along Z.
  near(placed.rect, { minX: 2.5, maxX: 3.5, minZ: 1, maxZ: 3 });
});

test("reads a heading past a whole turn as the same heading", (): void => {
  const once = locateFurnishingRect(MODEL, BOUNDS, 0, 0, 30);
  const again = locateFurnishingRect(MODEL, BOUNDS, 0, 0, 390);
  near(again.rotation, once.rotation);
  near(again.rect, once.rect);
});
