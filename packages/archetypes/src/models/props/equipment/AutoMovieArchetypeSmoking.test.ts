import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeLighter } from "../household/AutoMovieArchetypeLighter";
import { AutoMovieArchetypeCigarette } from "./AutoMovieArchetypeCigarette";
import { AutoMovieArchetypeSmoking } from "./AutoMovieArchetypeSmoking";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeSmoking.Kind,
    (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>
  >
> = {
  cigarette: (seed) => AutoMovieArchetypeCigarette.create({}, seed),
  lighter: (seed) => AutoMovieArchetypeLighter.create({}, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeSmoking.KINDS,
      (kind, seed) => AutoMovieArchetypeSmoking.create({ kind }, seed),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(AutoMovieArchetypeSmoking.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeSmoking.create(
        { kind, ...dimensions } as AutoMovieArchetypeSmoking.IParams,
        1,
      ),
    ),
    [],
  );
});
