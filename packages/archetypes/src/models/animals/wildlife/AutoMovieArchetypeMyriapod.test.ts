import { test } from "vitest";

import { assertDetailSelection } from "../../../internal/test/archetypes/assertDetailSelection";
import { assertRoundLink } from "../../../internal/test/archetypes/assertRoundLink";
import { AutoMovieArchetypeMyriapod as Myriapod } from "./AutoMovieArchetypeMyriapod";

for (const seed of [1, 7])
  test(`Myriapod selects a detailed body1 at seed ${seed} without changing physical parts`, () => {
    const params: Myriapod.IParams = { ...Myriapod.REFERENCE, build: { segments: seed === 1 ? 12 : 8 } };
    const { base, detailed } = assertDetailSelection(
      (options) => Myriapod.create({ ...params, ...options }, seed),
      "body1",
      [{ segment2: [-60] }, { segment3: [60] }],
    );
    for (const [index, part] of detailed.entries())
      if (part.name?.startsWith("body")) assertRoundLink(base[index]!, part);
  });
