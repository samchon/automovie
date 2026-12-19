import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../executable/cases/internal/inspectArchetypeKindSelection";
import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBookcase } from "./AutoMovieArchetypeBookcase";
import { AutoMovieArchetypeDrawerUnit } from "./AutoMovieArchetypeDrawerUnit";
import { AutoMovieArchetypeHingedCabinet } from "./AutoMovieArchetypeHingedCabinet";
import { AutoMovieArchetypeStorage } from "./AutoMovieArchetypeStorage";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeStorage.Kind,
    (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>
  >
> = {
  wardrobe: (seed) => AutoMovieArchetypeHingedCabinet.create({ kind: "wardrobe" }, seed),
  chest: (seed) => AutoMovieArchetypeDrawerUnit.create({ kind: "chest" }, seed),
  filingCabinet: (seed) =>
    AutoMovieArchetypeDrawerUnit.create({ kind: "filingCabinet" }, seed),
  locker: (seed) => AutoMovieArchetypeHingedCabinet.create({ kind: "locker" }, seed),
  bookcase: (seed) => AutoMovieArchetypeBookcase.create({}, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeStorage.KINDS,
      (kind, seed) => AutoMovieArchetypeStorage.create({ kind }, seed),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(AutoMovieArchetypeStorage.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeStorage.create(
        { kind, ...dimensions } as AutoMovieArchetypeStorage.IParams,
        1,
      ),
    ),
    [],
  );
});
