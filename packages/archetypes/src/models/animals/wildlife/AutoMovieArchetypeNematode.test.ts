import { test } from "vitest";

import { assertDetailSelection } from "../../../internal/test/archetypes/assertDetailSelection";
import { AutoMovieArchetypeNematode as Nematode } from "./AutoMovieArchetypeNematode";

test("Nematode selects a detailed link1 without changing physical parts", () => {
  assertDetailSelection(
    (options) => Nematode.create({ ...Nematode.REFERENCE, diameter: 0.005, ...options }, 1),
    "link1",
    [{ segment6: [-60] }, { segment6: [60] }],
  );
});
