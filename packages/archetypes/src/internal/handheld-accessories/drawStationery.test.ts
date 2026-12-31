import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { STATIONERY_INPUTS } from "../../executable/cases/internal/STATIONERY_INPUTS";
import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";
import { AutoMovieArchetypePaper } from "../../models/props/equipment/AutoMovieArchetypePaper";
import { AutoMovieArchetypePen } from "../../models/props/equipment/AutoMovieArchetypePen";
import { AutoMovieArchetypeBook } from "../../models/props/household/AutoMovieArchetypeBook";

const MADE = {
  book: (sizes: object) => AutoMovieArchetypeBook.create({ ...STATIONERY_INPUTS.book, ...sizes }, 1),
  pen: (sizes: object) => AutoMovieArchetypePen.create({ ...STATIONERY_INPUTS.pen, ...sizes }, 1),
  paper: (sizes: object) => AutoMovieArchetypePaper.create({ ...STATIONERY_INPUTS.paper, format: "sheet", ...sizes }, 1),
  map: (sizes: object) => AutoMovieArchetypePaper.create({ ...STATIONERY_INPUTS.map, format: "foldedMap", ...sizes }, 1),
} as const satisfies Readonly<Record<string, (sizes: object) => IAutoMovieModelDeclaration>>;

test("each measured stationery field reports a zero specimen at the field", () => {
  for (const kind of Object.keys(MADE) as (keyof typeof MADE)[])
    for (const [field, value] of Object.entries(STATIONERY_INPUTS[kind])) {
      if (typeof value !== "number") continue;
      const faults = requireDrawnFaults(archetypeFamilyCompiler.model.compile(MADE[kind]({ [field]: 0 })), field);
      assert.ok(faults.some(({ segments }) => segments.includes(field)), `${kind}.${field}`);
    }
});
