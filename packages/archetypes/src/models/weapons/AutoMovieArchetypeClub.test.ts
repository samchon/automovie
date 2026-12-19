import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../executable/cases/internal/inspectArchetypeKindSelection";
import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBaseballBat } from "../sport/equipment/AutoMovieArchetypeBaseballBat";
import { AutoMovieArchetypeClub } from "./AutoMovieArchetypeClub";
import { AutoMovieArchetypePracticeBaton } from "./AutoMovieArchetypePracticeBaton";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeClub.Kind,
    (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>
  >
> = {
  bat: (seed) => AutoMovieArchetypeBaseballBat.create({}, seed),
  baton: (seed) => AutoMovieArchetypePracticeBaton.create({}, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeClub.KINDS,
      (kind, seed) => AutoMovieArchetypeClub.create({ kind }, seed),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(AutoMovieArchetypeClub.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeClub.create(
        { kind, ...dimensions } as AutoMovieArchetypeClub.IParams,
        1,
      ),
    ),
    [],
  );
});
