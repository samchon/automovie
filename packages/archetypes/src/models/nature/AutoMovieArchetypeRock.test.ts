import { test } from "vitest";

import { assertDetailSelection } from "../../internal/test/archetypes/assertDetailSelection";
import { AutoMovieArchetypeRock as Rock } from "./AutoMovieArchetypeRock";

for (const outline of ["0000000000000001", "0123456789abcdef"])
  test(`Rock selects a detailed irregular hull for outline ${outline}`, () => {
    const params: Rock.IParams = { kind: "boulder", form: "irregular", outline };
    assertDetailSelection(
      (options) => Rock.create({ ...params, ...options }, 1),
      "stone",
      [],
    );
  });

for (const seed of [1, 7])
  test(`Rock selects a detailed stone at seed ${seed} without changing physical parts`, () => {
    const params: Rock.IParams = { kind: seed === 1 ? "cobble" : "boulder", form: "ball" };
    assertDetailSelection(
      (options) => Rock.create({ ...params, ...options }, seed),
      "stone",
      [],
    );
  });
