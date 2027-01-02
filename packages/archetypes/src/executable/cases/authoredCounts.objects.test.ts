import { describe, test } from "vitest";

import type { IAuthoredCount } from "../../internal/test/archetypes/IAuthoredCount";
import { assertAuthoredCount } from "../../internal/test/archetypes/assertAuthoredCount";
import { AutoMovieArchetypeFork } from "../../templates/props/AutoMovieArchetypeFork";
import { AutoMovieArchetypeHairCare } from "../../templates/props/AutoMovieArchetypeHairCare";
import { AutoMovieArchetypeStandingLamp } from "../../templates/props/AutoMovieArchetypeStandingLamp";
import { AutoMovieArchetypeTabletopSocialProps } from "../../templates/props/AutoMovieArchetypeTabletopSocialProps";

/** Every object here has a stated mass, which what is left of it keeps. */
const kg = 0.5;
const each = (count: number): number => count;

const COUNTED: Readonly<Record<string, IAuthoredCount>> = {
  "a fork without tines": {
    part: (tines) => AutoMovieArchetypeFork.part({ kg, tines }),
    input: "tines", least: 2, built: each, group: /tine\d/, kg,
  },
  "a lamp without wires": {
    part: (spokes) => AutoMovieArchetypeStandingLamp.part({ kg, spokes }),
    input: "course", least: 1, built: each, group: /spokes\[\d+\]/, kg,
  },
  "a dryer without spokes": {
    part: (spokes) => AutoMovieArchetypeHairCare.part({
      kind: "hairdryer", kg, ...(spokes === undefined ? {} : { build: { spokes } }),
    }),
    input: "course", least: 0, built: each, group: /spokes\[\d+\]/, kg,
  },
  "a box without matches": {
    part: (matches) => AutoMovieArchetypeTabletopSocialProps.part({ kind: "matchbox", kg, matches }),
    input: "course", least: 0, built: (count) => 2 * count, group: /matches\[\d+\]/, kg,
  },
};

describe("authored counts of objects", () => {
  for (const [name, row] of Object.entries(COUNTED))
    test(`reports ${name}`, () => assertAuthoredCount(row));
});
