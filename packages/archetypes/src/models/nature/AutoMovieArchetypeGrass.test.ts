import { test } from "vitest";

import { assertDetailSelection } from "../../internal/test/archetypes/assertDetailSelection";
import { AutoMovieArchetypeGrass as Grass } from "./AutoMovieArchetypeGrass";

test("Grass selects a detailed blade-0 without changing physical parts", () => {
  assertDetailSelection(
    (options) => Grass.create(options, 1),
    "blade-0",
    [{ blade0: [-90] }, { blade0: [90] }],
  );
});
