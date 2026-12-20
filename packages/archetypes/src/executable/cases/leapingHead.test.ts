import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeHorse } from "../../models/animals/equine/AutoMovieArchetypeHorse";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";

/** The second pommel a side-saddle rider's lower leg presses up against. */
test("the leaping head is a bar gripped where the near leg lies under it", (): void => {
  const head = requireArchetypeFixture(
    AutoMovieArchetypeHorse.create({ tack: "sidesaddle" }, 1),
  ).affordance("leapingHead");
  assert.equal(head.kind, "bar");
  assert.equal(head.aperture, 0.04);
  assert.ok((head.length ?? 0) > 0.1 && (head.length ?? 0) < 0.15, `${head.length}`);

  const axis = (of: "x" | "y" | "z"): IAutoMovieVector3 =>
    AutoMovieGeometryTransform.axis(head.frame, of);
  // It stands off the near side of the horse, its face turned down to the leg.
  assert.ok(head.frame.translation.x > 0, "not on the near side");
  assert.ok(axis("y").y < -0.8, `faces ${axis("y").y} upward`);
});
