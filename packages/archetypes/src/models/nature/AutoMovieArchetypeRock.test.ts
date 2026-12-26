import { test } from "vitest";

import { assertDetailSelection } from "../../internal/test/archetypes/assertDetailSelection";
import { AutoMovieArchetypeRock as Rock } from "./AutoMovieArchetypeRock";

for (const params of [
  { kind: "boulder", form: "irregular", outline: "0123456789abcdef" },
  { kind: "cobble", form: "ball" },
] as const satisfies readonly Rock.IParams[])
  test(`Rock selects a detailed ${params.form} stone without changing physical parts`, () => {
    assertDetailSelection(
      (options) => Rock.create({ ...params, ...options }, 1),
      "stone",
      [],
    );
  });
