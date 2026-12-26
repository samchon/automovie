import { test } from "vitest";

import { assertDetailSelection } from "../../../internal/test/archetypes/assertDetailSelection";
import { AutoMovieArchetypeInsect as Insect } from "./AutoMovieArchetypeInsect";

for (const seed of [1, 7])
  test(`Insect selects a detailed thorax at seed ${seed} without changing physical parts`, () => {
    const params: Insect.IParams = {};
    assertDetailSelection(
      (options) => Insect.create({ ...params, ...options }, seed),
      "thorax",
      [{ leftWing: [-45] }, { rightWing: [90] }],
    );
  });
