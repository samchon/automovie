import assert from "node:assert/strict";
import { test } from "vitest";

import * as primitives from "./primitives";
import { AutoMovieArchetypePart } from "./primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContactSurface } from "./primitives/physics/AutoMovieArchetypeContactSurface";

test("primitive barrel resolves assembly and contact operations without template imports", () => {
  assert.equal(primitives.AutoMovieArchetypePart, AutoMovieArchetypePart);
  assert.equal(primitives.AutoMovieArchetypeContactSurface, AutoMovieArchetypeContactSurface);
  assert.deepEqual(primitives.AutoMovieArchetypePart.ref("fork", "axle"), { use: "fork", name: "axle" });
  assert.equal(Object.hasOwn(primitives, "AutoMovieArchetypeDrinkware"), false);
});
