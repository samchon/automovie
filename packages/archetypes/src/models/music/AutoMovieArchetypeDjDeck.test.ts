import { describe, test } from "vitest";

import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { AutoMovieArchetypeDjDeck } from "./AutoMovieArchetypeDjDeck";

const { REFERENCE, create } = AutoMovieArchetypeDjDeck;

describe("AutoMovieArchetypeDjDeck", (): void => {
  test("reports platters wider than the console", (): void => {
    assertArchetypeFault(create({ ...REFERENCE, platterDiameter: 0.6 }), "The platters lie within the console's width.");
  });

  test("reports faders that run into the knobs", (): void => {
    assertArchetypeFault(create({ ...REFERENCE, faderTravel: 0.15 }), /[Ff]ader\S* enters .* into \S*[Kk]nob/);
  });
});
