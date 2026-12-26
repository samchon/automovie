import { test } from "vitest";

import { assertDetailSelection } from "../../../internal/test/archetypes/assertDetailSelection";
import { AutoMovieArchetypeInsect as Insect } from "./AutoMovieArchetypeInsect";

test("Insect selects a detailed thorax without changing physical parts", () => {
  assertDetailSelection(
    (options) => Insect.create(options, 1),
    "thorax",
    [{ leftWing: [-45] }, { rightWing: [90] }],
  );
});
