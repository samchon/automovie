import assert from "node:assert/strict";
import { test } from "vitest";

import { COSTUME_INPUTS } from "../../executable/cases/internal/COSTUME_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeKindFaults } from "../../executable/cases/internal/inspectArchetypeKindFaults";
import { AutoMovieArchetypeHolster } from "./AutoMovieArchetypeHolster";

const INPUTS: Readonly<
  Record<AutoMovieArchetypeHolster.Kind, Readonly<Record<string, number>>>
> = {
  holster: COSTUME_INPUTS.holster,
  scabbard: COSTUME_INPUTS.scabbard,
  sheath: COSTUME_INPUTS.sheath,
  quiver: COSTUME_INPUTS.quiver,
  pouch: COSTUME_INPUTS.pouch,
};

test("reports every kind's cited banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindFaults(
      AutoMovieArchetypeHolster.BANDS,
      (kind, dimensions) =>
        AutoMovieArchetypeHolster.create(
          {
            kind,
            ...INPUTS[kind],
            ...dimensions,
          } as AutoMovieArchetypeHolster.IParams,
          1,
        ),
    ),
    [],
  );
});

test("reports omitted unmeasured dimensions and inactive cross-kind dimensions", (): void => {
  assert.ok(
    !compiler.model.compile(
      AutoMovieArchetypeHolster.create({ kind: "holster" }, 1),
    ).success,
  );
  assert.ok(
    !compiler.model.compile(
      AutoMovieArchetypeHolster.create({ kind: "quiver" }, 1),
    ).success,
  );
  assert.ok(
    !compiler.model.compile(
      AutoMovieArchetypeHolster.create(
        {
          kind: "quiver",
          ...COSTUME_INPUTS.quiver,
          ride: 0,
        } as AutoMovieArchetypeHolster.IParams,
        1,
      ),
    ).success,
  );
});
