import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { STATIONERY_INPUTS } from "../../executable/cases/internal/STATIONERY_INPUTS";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBook } from "../../templates/props/AutoMovieArchetypeBook";
import { AutoMovieArchetypePaper } from "../../templates/props/AutoMovieArchetypePaper";
import { AutoMovieArchetypePen } from "../../templates/props/AutoMovieArchetypePen";
import { readPartProducts } from "../test/part-changes/readPartProducts";

const MADE = {
  book: (sizes: Readonly<Record<string, unknown>>): IAutoMoviePartAssembly => {
    const { kind: _kind, mass: kg, ...rest } = STATIONERY_INPUTS.book;
    return AutoMovieArchetypeBook.part({ ...rest, kg, ...sizes });
  },
  pen: (sizes: Readonly<Record<string, unknown>>): IAutoMoviePartAssembly => {
    const { kind: _kind, mass: kg, ...rest } = STATIONERY_INPUTS.pen;
    return AutoMovieArchetypePen.part({ ...rest, kg, ...sizes });
  },
  paper: (sizes: Readonly<Record<string, unknown>>): IAutoMoviePartAssembly => {
    const { kind: _kind, mass: kg, ...rest } = STATIONERY_INPUTS.paper;
    return AutoMovieArchetypePaper.part({ ...rest, format: "sheet", kg, ...sizes });
  },
  map: (sizes: Readonly<Record<string, unknown>>): IAutoMoviePartAssembly => {
    const { kind: _kind, mass: kg, ...rest } = STATIONERY_INPUTS.map;
    return AutoMovieArchetypePaper.part({ ...rest, format: "foldedMap", kg, ...sizes });
  },
} as const;

test("each measured stationery field reports a zero specimen at the field", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const kind of Object.keys(MADE) as (keyof typeof MADE)[]) {
      for (const [field, value] of Object.entries(STATIONERY_INPUTS[kind])) {
        if (typeof value !== "number") continue;
        const key = field === "mass" ? "kg" : field;
        const product = readPartProducts(
          compiler,
          AutoMovieArchetypePart.use(MADE[kind]({ [key]: 0 }), { seed: 1 }),
        );
        assert.ok(
          product.errors.some(({ path }) => path.endsWith(field) || path.endsWith(key)),
          `${kind}.${field}: ${JSON.stringify(product.errors)}`,
        );
      }
    }
  } finally {
    compiler.close();
  }
});
