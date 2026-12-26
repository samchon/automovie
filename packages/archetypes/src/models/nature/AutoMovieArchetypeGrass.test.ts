import { test } from "vitest";

import { assertDetailSelection } from "../../internal/test/archetypes/assertDetailSelection";
import { AutoMovieArchetypeGrass as Grass } from "./AutoMovieArchetypeGrass";

for (const seed of [1, 7])
  test(`Grass selects a detailed blade-0 at seed ${seed} without changing physical parts`, () => {
    const params: Grass.IParams = {};
    assertDetailSelection(
      (options) => Grass.create({ ...params, ...options }, seed),
      "blade-0",
      [{ blade0: [-90] }, { blade0: [90] }],
    );
  });
