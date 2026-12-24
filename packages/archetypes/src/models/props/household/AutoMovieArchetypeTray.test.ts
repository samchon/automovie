import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import { TABLETOP_INPUTS } from "../../../executable/cases/internal/TABLETOP_INPUTS";
import { AutoMovieArchetypeCarryBasket } from "../container/AutoMovieArchetypeCarryBasket";
import { AutoMovieArchetypeServingTray } from "./AutoMovieArchetypeServingTray";
import { AutoMovieArchetypeTray } from "./AutoMovieArchetypeTray";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const location: IAutoMovieCompilerLocation = {
  file: "src/models/props/household/AutoMovieArchetypeTray.test.ts",
  line: 15,
  column: 18,
};

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeTray.Kind,
    (seed: number) => IAutoMovieModelDeclaration
  >
> = {
  tray: (seed) =>
    AutoMovieArchetypeServingTray.create(
      { location, ...TABLETOP_INPUTS.tray },
      seed,
    ),
  basket: (seed) =>
    AutoMovieArchetypeCarryBasket.create(
      { location, ...TABLETOP_INPUTS.basket },
      seed,
    ),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeTray.KINDS,
      (kind, seed) =>
        AutoMovieArchetypeTray.create(
          {
            location,
            kind,
            ...(kind === "tray"
              ? TABLETOP_INPUTS.tray
              : TABLETOP_INPUTS.basket),
          } as AutoMovieArchetypeTray.IParams,
          seed,
        ),
      OWN,
    ),
    [],
  );
});

test("gives each kind's own function under its key", (): void => {
  assert.equal(
    AutoMovieArchetypeTray.PRODUCERS.tray,
    AutoMovieArchetypeServingTray.create,
  );
  assert.equal(
    AutoMovieArchetypeTray.PRODUCERS.basket,
    AutoMovieArchetypeCarryBasket.create,
  );
});

test("reports missing or impossible tray and basket measurements", (): void => {
  assert.ok(
    !compiler.model.compile(
      AutoMovieArchetypeServingTray.create(
        { location, model: "smorling", wall: 0.012 },
        1,
      ),
    ).success,
    "tray without mass",
  );
  assert.ok(
    !compiler.model.compile(
      AutoMovieArchetypeServingTray.create(
        { location, model: "smorling", mass: 0.7, wall: 0.03 },
        1,
      ),
    ).success,
    "tray wall equal to height",
  );
  assert.ok(
    !compiler.model.compile(
      AutoMovieArchetypeCarryBasket.create(
        { location, model: "risatorp25", mass: 0.55, wall: 0.012 },
        1,
      ),
    ).success,
    "basket without grip and clearance",
  );
  assert.ok(
    !compiler.model.compile(
      AutoMovieArchetypeCarryBasket.create(
        {
          location,
          model: "risatorp25",
          mass: 0.55,
          wall: 0.012,
          grip: 0.3,
          clearance: 0.12,
        },
        1,
      ),
    ).success,
    "basket grip wider than depth",
  );
  assert.ok(
    !compiler.model.compile(
      AutoMovieArchetypeCarryBasket.create(
        {
          location,
          model: "risatorp25",
          mass: 0.55,
          wall: 0.012,
          grip: 0.04,
          clearance: 0.01,
        },
        1,
      ),
    ).success,
    "basket carrying bar intersecting rim",
  );
  const crossKind = compiler.model.compile(
    AutoMovieArchetypeTray.create(
      {
        location,
        kind: "tray",
        model: "smorling",
        ...TABLETOP_INPUTS.tray,
        grip: 0.025,
      },
      1,
    ),
  );
  const faults = requireDrawnFaults(crossKind);
  assert.ok(
    faults.some(({ segments }) => segments.includes("grip")),
    "tray cross-kind fault names grip",
  );
});
