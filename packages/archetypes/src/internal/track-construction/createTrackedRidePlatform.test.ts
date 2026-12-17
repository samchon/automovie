import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieAffordance, IAutoMovieTransform } from "@automovie/interface";

import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { createTrackedRidePlatform } from "./createTrackedRidePlatform";

const IDENTITY: IAutoMovieTransform = { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };

/** A boarding strip 0.6 m wide and 1 m deep beside the car, 0.5 m up. */
const boarding = (side: number): IAutoMovieAffordance => ({
  id: "boarding",
  kind: "surface",
  frame: { ...IDENTITY, translation: { x: side * 0.8, y: 0.5, z: 0 } },
  extent: null,
  width: 0.6,
  depth: 1,
});

test("meets the strip's outer edge at its height, on the side it is on", (): void => {
  for (const side of [1, -1]) {
    const surface = requireArchetypeFixture(createTrackedRidePlatform("ride/stops/start", IDENTITY, boarding(side), side));
    assert.deepEqual(surface.height, { kind: "constant", value: 0.5 });
    const reach: number[] = surface.polygon.map(({ x }) => side * x);
    assert.ok(Math.abs(Math.min(...reach) - 1.1) <= 1e-12);
    assert.ok(Math.max(...reach) > 1.1);
  }
});
