import assert from "node:assert/strict";
import { test } from "vitest";

import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { CONTAINER_INPUTS } from "../../../executable/cases/internal/CONTAINER_INPUTS";
import { inspectArchetypeKindFaults } from "../../../executable/cases/internal/inspectArchetypeKindFaults";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import { AutoMovieArchetypeAshtray } from "../household/AutoMovieArchetypeAshtray";
import { AutoMovieArchetypeCookingPot } from "../household/AutoMovieArchetypeCookingPot";
import { AutoMovieArchetypeBowl } from "./AutoMovieArchetypeBowl";
import { AutoMovieArchetypeVase } from "./AutoMovieArchetypeVase";
import { AutoMovieArchetypeVessel } from "./AutoMovieArchetypeVessel";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeVessel.Kind,
    (seed: number) => IAutoMovieModelDeclaration
  >
> = {
  bowl: (seed) => AutoMovieArchetypeBowl.create({}, seed),
  ashtray: (seed) =>
    AutoMovieArchetypeAshtray.create({}, seed),
  saucepan: (seed) =>
    AutoMovieArchetypeCookingPot.create(
      { ...CONTAINER_INPUTS.vessel.saucepan },
      seed,
    ),
  stockpot: (seed) =>
    AutoMovieArchetypeCookingPot.create(
      { ...CONTAINER_INPUTS.vessel.stockpot },
      seed,
    ),
  vase: (seed) =>
    AutoMovieArchetypeVase.create(
      {
        diameter: CONTAINER_INPUTS.vessel.vase.diameter,
        mass: CONTAINER_INPUTS.vessel.vase.mass,
      },
      seed,
    ),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeVessel.KINDS,
      (kind, seed) =>
        AutoMovieArchetypeVessel.create(
          { ...CONTAINER_INPUTS.vessel[kind] },
          seed,
        ),
      OWN,
    ),
    [],
  );
});

/** Each kind as its entry in the table of producers builds it. */
const LISTED: typeof OWN = {
  bowl: (seed) =>
    AutoMovieArchetypeVessel.PRODUCERS.bowl({}, seed),
  ashtray: (seed) =>
    AutoMovieArchetypeVessel.PRODUCERS.ashtray({}, seed),
  saucepan: (seed) =>
    AutoMovieArchetypeVessel.PRODUCERS.saucepan(
      { ...CONTAINER_INPUTS.vessel.saucepan },
      seed,
    ),
  stockpot: (seed) =>
    AutoMovieArchetypeVessel.PRODUCERS.stockpot(
      { ...CONTAINER_INPUTS.vessel.stockpot },
      seed,
    ),
  vase: (seed) =>
    AutoMovieArchetypeVessel.PRODUCERS.vase(
      {
        diameter: CONTAINER_INPUTS.vessel.vase.diameter,
        mass: CONTAINER_INPUTS.vessel.vase.mass,
      },
      seed,
    ),
};

test("every listed producer builds what that kind's own family builds", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeVessel.KINDS,
      (kind, seed) => LISTED[kind](seed),
      OWN,
    ),
    [],
  );
});

test("reports every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindFaults(
      AutoMovieArchetypeVessel.BANDS,
      (kind, dimensions) =>
        AutoMovieArchetypeVessel.create(
          {
            ...CONTAINER_INPUTS.vessel[kind],
            ...dimensions,
          } as AutoMovieArchetypeVessel.IParams,
          1,
        ),
    ),
    [],
  );
});
