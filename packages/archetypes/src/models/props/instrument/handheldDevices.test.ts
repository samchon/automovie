import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";
import { AutoMovieArchetypeCamera } from "./AutoMovieArchetypeCamera";
import { AutoMovieArchetypePhone } from "./AutoMovieArchetypePhone";
import { AutoMovieArchetypeRadio } from "./AutoMovieArchetypeRadio";
import { AutoMovieArchetypeRemote } from "./AutoMovieArchetypeRemote";
import { AutoMovieArchetypeTablet } from "./AutoMovieArchetypeTablet";

/** Each family's drawn model and what its makers state. */
const FAMILIES: Readonly<
  Record<
    string,
    {
      declaration: IAutoMovieModelDeclaration;
      models: Readonly<Record<string, Readonly<Partial<Record<string, number>>>>>;
    }
  >
> = {
  phone: { declaration: AutoMovieArchetypePhone.create({}, 1), models: AutoMovieArchetypePhone.MODELS },
  camera: { declaration: AutoMovieArchetypeCamera.create({}, 1), models: AutoMovieArchetypeCamera.MODELS },
  remote: { declaration: AutoMovieArchetypeRemote.create({}, 1), models: AutoMovieArchetypeRemote.MODELS },
  tablet: { declaration: AutoMovieArchetypeTablet.create({}, 1), models: AutoMovieArchetypeTablet.MODELS },
  radio: { declaration: AutoMovieArchetypeRadio.create({}, 1), models: AutoMovieArchetypeRadio.MODELS },
};

test("reports each dimension at twice the largest that a maker states", (): void => {
  for (const [family, { declaration, models }] of Object.entries(FAMILIES))
    for (const name of Object.keys(declaration.draw.units)) {
      const largest = Math.max(...Object.values(models).map((row) => row[name]!));
      const result = compiler.model.compile({
        ...declaration,
        draw: { ...declaration.draw, fixed: { [name]: largest * 2 } },
      });
      assert.ok(
        requireDrawnFaults(result).some(({ segments }) => segments.includes(name)),
        `${family} ${name}`,
      );
    }
});
