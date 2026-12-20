import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ACCESSORY_INPUTS } from "../../../executable/cases/internal/ACCESSORY_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import { AutoMovieArchetypeLighter } from "../household/AutoMovieArchetypeLighter";
import { AutoMovieArchetypeCigarette } from "./AutoMovieArchetypeCigarette";
import { AutoMovieArchetypeSmoking } from "./AutoMovieArchetypeSmoking";

const LOCATION = {
  file: "src/models/props/equipment/AutoMovieArchetypeSmoking.test.ts",
  line: 12,
  column: 1,
} as const;

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeSmoking.Kind,
    (seed: number) => IAutoMovieModelDeclaration
  >
> = {
  cigarette: (seed) =>
    AutoMovieArchetypeCigarette.create(
      { location: LOCATION, ...ACCESSORY_INPUTS.smoking.cigarette },
      seed,
    ),
  lighter: (seed) =>
    AutoMovieArchetypeLighter.create({ location: LOCATION }, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeSmoking.KINDS,
      (kind, seed) =>
        kind === "cigarette"
          ? AutoMovieArchetypeSmoking.create(
              {
                location: LOCATION,
                kind,
                ...ACCESSORY_INPUTS.smoking.cigarette,
              },
              seed,
            )
          : AutoMovieArchetypeSmoking.create({ location: LOCATION, kind }, seed),
      OWN,
    ),
    [],
  );
});

test("refuses a cigarette whose filter equals or exceeds its length", (): void => {
  const refused = compiler.model.compile(
    AutoMovieArchetypeSmoking.create({
      location: LOCATION,
      kind: "cigarette",
      ...ACCESSORY_INPUTS.smoking.cigarette,
      filter: ACCESSORY_INPUTS.smoking.cigarette.length,
    }),
  );
  assert.equal(refused.success, false);
  assert.ok(refused.errors.some(({ segments }) => segments.includes("filter")));
});
