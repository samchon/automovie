import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeAshtray } from "../household/AutoMovieArchetypeAshtray";
import { AutoMovieArchetypeCookingPot } from "../household/AutoMovieArchetypeCookingPot";
import { AutoMovieArchetypeBowl } from "./AutoMovieArchetypeBowl";
import { AutoMovieArchetypeVase } from "./AutoMovieArchetypeVase";
import { AutoMovieArchetypeVessel } from "./AutoMovieArchetypeVessel";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeVessel.Kind,
    (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>
  >
> = {
  bowl: (seed) => AutoMovieArchetypeBowl.create({}, seed),
  ashtray: (seed) => AutoMovieArchetypeAshtray.create({}, seed),
  saucepan: (seed) => AutoMovieArchetypeCookingPot.create({ kind: "saucepan" }, seed),
  stockpot: (seed) => AutoMovieArchetypeCookingPot.create({ kind: "stockpot" }, seed),
  vase: (seed) => AutoMovieArchetypeVase.create({}, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeVessel.KINDS,
      (kind, seed) => AutoMovieArchetypeVessel.create({ kind }, seed),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(AutoMovieArchetypeVessel.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeVessel.create(
        { kind, ...dimensions } as AutoMovieArchetypeVessel.IParams,
        1,
      ),
    ),
    [],
  );
});
