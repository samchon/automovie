import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { COSTUME_INPUTS } from "../../executable/cases/internal/COSTUME_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeKindRefusals } from "../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../executable/cases/internal/inspectArchetypeKindSelection";
import { AutoMovieArchetypeHolster } from "./AutoMovieArchetypeHolster";
import { AutoMovieArchetypeStageBladeCarrier } from "./AutoMovieArchetypeStageBladeCarrier";
import { AutoMovieArchetypeStageHolster } from "./AutoMovieArchetypeStageHolster";
import { AutoMovieArchetypeStagePouch } from "./AutoMovieArchetypeStagePouch";
import { AutoMovieArchetypeStageQuiver } from "./AutoMovieArchetypeStageQuiver";

const location: IAutoMovieCompilerLocation = {
  file: "src/models/weapons/AutoMovieArchetypeHolster.test.ts",
  line: 19,
  column: 18,
};

const INPUTS: Readonly<
  Record<AutoMovieArchetypeHolster.Kind, Readonly<Record<string, number>>>
> = {
  holster: COSTUME_INPUTS.holster,
  scabbard: COSTUME_INPUTS.scabbard,
  sheath: COSTUME_INPUTS.sheath,
  quiver: COSTUME_INPUTS.quiver,
  pouch: COSTUME_INPUTS.pouch,
};

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeHolster.Kind,
    (seed: number) => IAutoMovieModelDeclaration
  >
> = {
  holster: (seed) =>
    AutoMovieArchetypeStageHolster.create(
      { location, ...COSTUME_INPUTS.holster },
      seed,
    ),
  scabbard: (seed) =>
    AutoMovieArchetypeStageBladeCarrier.create(
      { location, kind: "scabbard", ...COSTUME_INPUTS.scabbard },
      seed,
    ),
  sheath: (seed) =>
    AutoMovieArchetypeStageBladeCarrier.create(
      { location, kind: "sheath", ...COSTUME_INPUTS.sheath },
      seed,
    ),
  quiver: (seed) =>
    AutoMovieArchetypeStageQuiver.create(
      { location, ...COSTUME_INPUTS.quiver },
      seed,
    ),
  pouch: (seed) =>
    AutoMovieArchetypeStagePouch.create(
      { location, ...COSTUME_INPUTS.pouch },
      seed,
    ),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeHolster.KINDS,
      (kind, seed) =>
        AutoMovieArchetypeHolster.create(
          { location, kind, ...INPUTS[kind] } as AutoMovieArchetypeHolster.IParams,
          seed,
        ),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's cited banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(
      AutoMovieArchetypeHolster.BANDS,
      (kind, dimensions) =>
        AutoMovieArchetypeHolster.create(
          {
            location,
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

test("refuses omitted unmeasured dimensions and inactive cross-kind dimensions", (): void => {
  assert.ok(
    !compiler.model.compile(
      AutoMovieArchetypeHolster.create({ location, kind: "holster" }, 1),
    ).success,
  );
  assert.ok(
    !compiler.model.compile(
      AutoMovieArchetypeHolster.create({ location, kind: "quiver" }, 1),
    ).success,
  );
  assert.ok(
    !compiler.model.compile(
      AutoMovieArchetypeHolster.create(
        {
          location,
          kind: "quiver",
          ...COSTUME_INPUTS.quiver,
          ride: 0,
        } as AutoMovieArchetypeHolster.IParams,
        1,
      ),
    ).success,
  );
});
