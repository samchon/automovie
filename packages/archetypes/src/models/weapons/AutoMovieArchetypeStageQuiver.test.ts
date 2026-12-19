import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeStageQuiver } from "./AutoMovieArchetypeStageQuiver";

test("opens the socket at the mouth and hangs belt and strap from the back at the mouth and halfway down", (): void => {
  const quiver = requireArchetypeFixture(AutoMovieArchetypeStageQuiver.create({}, 3));
  const { length, diameter } = quiver.dimensions;
  assert.ok(length !== undefined && diameter !== undefined);
  assert.deepEqual(quiver.affordance("socket").frame.translation, { x: 0, y: length, z: 0 });
  assert.deepEqual(quiver.affordance("belt").frame.translation, { x: -diameter / 2, y: length, z: 0 });
  assert.deepEqual(quiver.affordance("strap").frame.translation, { x: -diameter / 2, y: length / 2, z: 0 });
});
