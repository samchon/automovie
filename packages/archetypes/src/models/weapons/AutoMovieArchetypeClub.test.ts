import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindSelection } from "../../executable/cases/internal/inspectArchetypeKindSelection";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { SPORT_INPUTS } from "../../executable/cases/internal/SPORT_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeBaseballBat } from "../sport/equipment/AutoMovieArchetypeBaseballBat";
import { AutoMovieArchetypeClub } from "./AutoMovieArchetypeClub";
import { AutoMovieArchetypePracticeBaton } from "./AutoMovieArchetypePracticeBaton";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeClub.Kind,
    (seed: number) => IAutoMovieModelDeclaration
  >
> = {
  bat: (seed) => AutoMovieArchetypeBaseballBat.create({ location: { file: "src/models/weapons/AutoMovieArchetypeClub.test.ts", line: 20, column: 18 },  ...SPORT_INPUTS.baseballBat }, seed),
  baton: (seed) => AutoMovieArchetypePracticeBaton.create({ location: { file: "src/models/weapons/AutoMovieArchetypeClub.test.ts", line: 21, column: 20 },  mass: 0.61 }, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeClub.KINDS,
      (kind, seed) => select(kind, seed),
      OWN,
    ),
    [],
  );
});

test("lists the function of each kind's own family", (): void => {
  const { PRODUCERS } = AutoMovieArchetypeClub;
  assert.equal(PRODUCERS.bat, AutoMovieArchetypeBaseballBat.create);
  assert.equal(PRODUCERS.baton, AutoMovieArchetypePracticeBaton.create);
  assert.deepEqual(Object.keys(PRODUCERS), [...AutoMovieArchetypeClub.KINDS]);
});

function select(
  kind: AutoMovieArchetypeClub.Kind,
  seed: number,
  dimensions: Readonly<Record<string, number>> = {},
): IAutoMovieModelDeclaration {
  return kind === "bat"
    ? AutoMovieArchetypeClub.create({ location: { file: "src/models/weapons/AutoMovieArchetypeClub.test.ts", line: 50, column: 7 },  kind, ...SPORT_INPUTS.baseballBat, ...dimensions }, seed)
    : AutoMovieArchetypeClub.create({ location: { file: "src/models/weapons/AutoMovieArchetypeClub.test.ts", line: 51, column: 7 },  kind, mass: 0.61, ...dimensions }, seed);
}

test("reports the oversize barrel, a handle wider than its barrel and a massless baton", () => {
  for (const [kind, field, value] of [
    ["bat", "diameter", 2 * 2.61 * 0.0254],
    ["bat", "handleDiameter", 0.07],
    ["baton", "mass", 0],
  ] as const) {
    const built = compiler.model.compile(select(kind, 1, { [field]: value }));
    const faults = requireDrawnFaults(built);
    assert.ok(faults.some(({ segments }) => segments.includes(field)));
  }
});
