import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeWindInstrument } from "./AutoMovieArchetypeWindInstrument";

const { REFERENCE } = AutoMovieArchetypeWindInstrument;
const KINDS = ["flute", "saxophone", "trumpet"] as const;

const instrument = (
  kind: AutoMovieArchetypeWindInstrument.Kind,
  dimensions: Partial<
    Record<AutoMovieArchetypeWindInstrument.Dimension, number>
  >,
): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeWindInstrument.create({
    location: {
      file: "src/models/music/AutoMovieArchetypeWindInstrument.test.ts",
      line: 17,
      column: 3,
    },
    kind,
    ...dimensions,
  });

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;

describe("AutoMovieArchetypeWindInstrument", (): void => {
  test("builds each kind from its reference layout", (): void => {
    for (const kind of KINDS)
      assert.ok(compiles(instrument(kind, REFERENCE[kind])), kind);
  });

  test("paints an instrument in its author's color", (): void => {
    const declaration = AutoMovieArchetypeWindInstrument.create({
      location: {
        file: "src/models/music/AutoMovieArchetypeWindInstrument.test.ts",
        line: 41,
        column: 25,
      },
      kind: "trumpet",
      ...REFERENCE.trumpet,
      build: { trumpet: { bodyColor: "#d8dbe0" }, flute: { tubeColor: "#a83c32" } },
    });
    const color = (id: string) => declaration.parts.find((part) => part.id === id)!.color;
    assert.equal(color("leadPipe"), "#d8dbe0");
    assert.equal(color("bell"), AutoMovieArchetypeWindInstrument.BUILD.trumpet.bellColor);
  });

  test("reports the measures of another kind", (): void => {
    assert.ok(!compiles(instrument("flute", REFERENCE.trumpet)));
  });

  test("reports valves that overlap", (): void => {
    const trumpet = { ...REFERENCE.trumpet, valveSpacing: 0.01 };
    assert.ok(!compiles(instrument("trumpet", trumpet)));
  });
});
