import { describe, test } from "vitest";

import type { IAuthoredCount } from "../../internal/test/archetypes/IAuthoredCount";
import { assertAuthoredCount } from "../../internal/test/archetypes/assertAuthoredCount";
import { AutoMovieArchetypeFork } from "../../models/props/household/AutoMovieArchetypeFork";
import { AutoMovieArchetypeHairCare } from "../../models/props/household/AutoMovieArchetypeHairCare";
import { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import { AutoMovieArchetypeStandingLamp } from "../../models/props/household/AutoMovieArchetypeStandingLamp";
import { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";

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
    input: "spokes", least: 1, built: each, group: /spoke\d/, kg,
  },
  "a grater without columns": {
    part: (columns) => AutoMovieArchetypeKitchenUtensil.part({ kind: "grater", kg, columns, rows: 2 }),
    input: "columns", least: 1, built: (count) => 2 * count, group: /tooth\d/, kg,
  },
  "a grater without rows": {
    part: (rows) => AutoMovieArchetypeKitchenUtensil.part({ kind: "grater", kg, rows, columns: 3 }),
    input: "rows", least: 1, built: (count) => 3 * count, group: /tooth\d/, kg,
  },
  "a blade without slots": {
    part: (slots) => AutoMovieArchetypeKitchenUtensil.part({ kind: "spatula", kg, slots }),
    input: "slots", least: 0, built: () => 0, group: /slot/, kg,
  },
  "a whisk without loops": {
    part: (loops) => AutoMovieArchetypeKitchenUtensil.part({ kind: "whisk", kg, loops }),
    input: "loops", least: 1, built: each, group: /loop\d/, kg,
  },
  "a dryer without spokes": {
    part: (spokes) => AutoMovieArchetypeHairCare.part({
      kind: "hairdryer", kg, ...(spokes === undefined ? {} : { build: { spokes } }),
    }),
    input: "spokes", least: 0, built: each, group: /grilleSpoke\d/, kg,
  },
  "a box without matches": {
    part: (matches) => AutoMovieArchetypeTabletopSocialProps.part({ kind: "matchbox", kg, matches }),
    input: "matches", least: 0, built: (count) => 2 * count, group: /match(Head)?\d/, kg,
  },
};

describe("authored counts of objects", () => {
  for (const [name, row] of Object.entries(COUNTED))
    test(`reports ${name}`, () => assertAuthoredCount(row));
});
