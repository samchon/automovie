import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeGamepad } from "./AutoMovieArchetypeGamepad";

describe("AutoMovieArchetypeGamepad", (): void => {
  test("lets a wide pad stand beside its stick, not only behind it", (): void => {
    const shallow = (stickSpread: number) =>
      AutoMovieArchetypeGamepad.create({
        ...AutoMovieArchetypeGamepad.REFERENCE, bodyDepth: 0.05, stickSpread,
      });
    assertArchetypeFault(shallow(0.07), "leftRing enters");
    requireArchetypeFixture(compiler.model.compile(shallow(0.05)));
  });
});
