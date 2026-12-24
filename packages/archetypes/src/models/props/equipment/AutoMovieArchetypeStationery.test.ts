import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindFaults } from "../../../executable/cases/internal/inspectArchetypeKindFaults";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { STATIONERY_INPUTS } from "../../../executable/cases/internal/STATIONERY_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeBook } from "../household/AutoMovieArchetypeBook";
import { AutoMovieArchetypeClipboard } from "./AutoMovieArchetypeClipboard";
import { AutoMovieArchetypePaper } from "./AutoMovieArchetypePaper";
import { AutoMovieArchetypePen } from "./AutoMovieArchetypePen";
import { AutoMovieArchetypeStationery } from "./AutoMovieArchetypeStationery";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

/** The family that builds each kind on its own; paper and map are its formats. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeStationery.Kind,
    (seed: number) => IAutoMovieModelDeclaration
  >
> = {
  book: (seed) => AutoMovieArchetypeBook.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeStationery.test.ts", line: 22, column: 19 },  ...STATIONERY_INPUTS.book }, seed),
  paper: (seed) => AutoMovieArchetypePaper.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeStationery.test.ts", line: 23, column: 20 },  ...STATIONERY_INPUTS.paper, format: "sheet" }, seed),
  pen: (seed) => AutoMovieArchetypePen.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeStationery.test.ts", line: 24, column: 18 },  ...STATIONERY_INPUTS.pen }, seed),
  clipboard: (seed) => AutoMovieArchetypeClipboard.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeStationery.test.ts", line: 25, column: 24 }, }, seed),
  map: (seed) => AutoMovieArchetypePaper.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeStationery.test.ts", line: 26, column: 18 },  ...STATIONERY_INPUTS.map, format: "foldedMap" }, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeStationery.KINDS,
      (kind, seed) => AutoMovieArchetypeStationery.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeStationery.test.ts", line: 33, column: 23 },  ...STATIONERY_INPUTS[kind] }, seed),
      OWN,
    ),
    [],
  );
});

test("reports every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindFaults(AutoMovieArchetypeStationery.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeStationery.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeStationery.test.ts", line: 43, column: 7 },  ...STATIONERY_INPUTS[kind], ...dimensions }, 1),
    ),
    [],
  );
});

test("each measured stationery field reports a zero specimen at the field", () => {
  for (const row of Object.values(STATIONERY_INPUTS)) {
    for (const [field, value] of Object.entries(row)) {
      if (typeof value !== "number") continue;
      const declaration = AutoMovieArchetypeStationery.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeStationery.test.ts", line: 53, column: 27 },  ...row, [field]: 0 }, 1);
      const result = compiler.model.compile(declaration);
      const faults = requireDrawnFaults(result, field);
      assert.ok(faults.some(({ segments }) => segments.includes(field)), field);
    }
  }
});
