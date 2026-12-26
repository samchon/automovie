import { test } from "vitest";

import { assertDetailSelection } from "../../internal/test/archetypes/assertDetailSelection";
import { AutoMovieArchetypeFireRing as FireRing } from "./AutoMovieArchetypeFireRing";

for (const seed of [1, 7])
  test(`FireRing selects a detailed plate at seed ${seed} without changing physical parts`, () => {
    const params: FireRing.IParams = { kind: "campground", plates: seed === 1 ? undefined : 8 };
    assertDetailSelection(
      (options) => FireRing.create({ ...params, ...options }, seed),
      "plate",
      [],
    );
  });
