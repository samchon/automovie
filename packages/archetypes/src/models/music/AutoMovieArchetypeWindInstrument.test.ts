import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { AutoMovieArchetypeWindInstrument } from "./AutoMovieArchetypeWindInstrument";

const { REFERENCE, create } = AutoMovieArchetypeWindInstrument;

describe("AutoMovieArchetypeWindInstrument", (): void => {
  test("paints an instrument in its author's color for its own kind", (): void => {
    const { parts } = create({
      kind: "trumpet",
      ...REFERENCE.trumpet,
      colors: { trumpet: { body: "#d8dbe0" }, flute: { tube: "#a83c32" } },
    });
    assert.equal(parts.find(({ id }) => id === "leadPipe")!.color, "#d8dbe0");
  });

  test("reports valves that overlap", (): void => {
    assertArchetypeFault(
      create({ kind: "trumpet", ...REFERENCE.trumpet, valveSpacing: 0.01 }), /[Vv]alve\S* enters .* into \S*[Vv]alve/,
    );
  });
});
