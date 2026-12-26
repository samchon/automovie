import { test } from "vitest";

import { assertDetailSelection } from "../../../internal/test/archetypes/assertDetailSelection";
import { AutoMovieArchetypeNematode as Nematode } from "./AutoMovieArchetypeNematode";

for (const seed of [1, 7])
  test(`Nematode selects a detailed link1 at seed ${seed} without changing physical parts`, () => {
    const params: Nematode.IParams = { ...Nematode.REFERENCE, diameter: seed === 1 ? 0.005 : 0.007 };
    assertDetailSelection(
      (options) => Nematode.create({ ...params, ...options }, seed),
      "link1",
      [{ segment6: [-60] }, { segment6: [60] }],
    );
  });
