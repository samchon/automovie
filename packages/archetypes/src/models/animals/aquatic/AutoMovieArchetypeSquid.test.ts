import { test } from "vitest";

import { assertDetailSelection } from "../../../internal/test/archetypes/assertDetailSelection";
import { AutoMovieArchetypeSquid as Squid } from "./AutoMovieArchetypeSquid";

test("Squid selects a detailed head without changing physical parts", () => {
  assertDetailSelection(
    (options) => Squid.create({ ...Squid.REFERENCE, mantleDiameter: 0.07, ...options }, 1),
    "head",
    [{ leftFin: [-45] }, { contraction: [1], rightFin: [45] }],
  );
});
