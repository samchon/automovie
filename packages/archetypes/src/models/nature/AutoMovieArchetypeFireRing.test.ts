import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDetailSelection } from "../../internal/test/archetypes/assertDetailSelection";
import { prepareDrawnSurface } from "../../internal/test/archetypes/prepareDrawnSurface";
import { AutoMovieArchetypeFireRing as FireRing } from "./AutoMovieArchetypeFireRing";

test("FireRing selects a detailed plate without changing physical parts", () => {
  assertDetailSelection(
    (options) => FireRing.create({ kind: "campground", plates: 8, ...options }, 1),
    "plate",
    [],
  );
});

test("the round band has no plate seam and both rings stand on the stated wall", () => {
  const radius: number = 15 * 0.0254;
  const height: number = 8 * 0.0254;
  const wall: number = (3 / 16) * 0.0254;
  for (const options of [{}, { plates: 8 }] as const) {
    const band = prepareDrawnSurface(FireRing.create({
      kind: "campground", ...options, detail: "high",
    }, 1));
    const middle = { x: 0, y: height / 2, z: radius - wall / 2 };
    assert.ok(band.distance(band.site("edge")) < 1e-10);
    assert.ok(band.distance({ ...middle, y: 0 }) < 1e-10);
    assert.ok(band.distance({ ...middle, z: radius }) < 1e-10);
    assert.ok(band.distance({ ...middle, z: radius - wall }) < 1e-10);
    assert.ok(band.distance({ ...middle, z: 0 }) > radius - 2 * wall);
    if (!("plates" in options)) {
      assert.equal(band.count, 1);
      // The cut follows the rim, not every boundary between two convex cells.
      assert.ok(band.distance({ ...middle, y: height, z: radius - wall / 8 }) < 1e-10);
      assert.ok(band.distance({ ...middle, y: height, z: radius }) > 0);
    }
  }
});
