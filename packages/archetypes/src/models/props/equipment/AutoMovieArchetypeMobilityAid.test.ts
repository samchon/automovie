import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeCane } from "./AutoMovieArchetypeCane";
import { AutoMovieArchetypeInfusionStand } from "./AutoMovieArchetypeInfusionStand";
import { AutoMovieArchetypeMobilityAid } from "./AutoMovieArchetypeMobilityAid";
import { AutoMovieArchetypeWalker } from "./AutoMovieArchetypeWalker";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeMobilityAid.Kind,
    (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>
  >
> = {
  cane: (seed) => AutoMovieArchetypeCane.create({}, seed),
  walker: (seed) => AutoMovieArchetypeWalker.create({}, seed),
  infusionStand: (seed) => AutoMovieArchetypeInfusionStand.create({}, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeMobilityAid.KINDS,
      (kind, seed) => AutoMovieArchetypeMobilityAid.create({ kind }, seed),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(AutoMovieArchetypeMobilityAid.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeMobilityAid.create(
        { kind, ...dimensions } as AutoMovieArchetypeMobilityAid.IParams,
        1,
      ),
    ),
    [],
  );
});
