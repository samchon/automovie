import { test } from "vitest";

import { assertDetailSelection } from "../../internal/test/archetypes/assertDetailSelection";
import { AutoMovieArchetypeFireRing as FireRing } from "./AutoMovieArchetypeFireRing";

test("FireRing selects a detailed plate without changing physical parts", () => {
  assertDetailSelection(
    (options) => FireRing.create({ kind: "campground", plates: 8, ...options }, 1),
    "plate",
    [],
  );
});
