import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeCarryBasket } from "../container/AutoMovieArchetypeCarryBasket";
import { AutoMovieArchetypeServingTray } from "./AutoMovieArchetypeServingTray";
import { AutoMovieArchetypeTray } from "./AutoMovieArchetypeTray";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeTray.Kind,
    (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>
  >
> = {
  tray: (seed) => AutoMovieArchetypeServingTray.create({}, seed),
  basket: (seed) => AutoMovieArchetypeCarryBasket.create({}, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeTray.KINDS,
      (kind, seed) => AutoMovieArchetypeTray.create({ kind }, seed),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(AutoMovieArchetypeTray.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeTray.create(
        { kind, ...dimensions } as AutoMovieArchetypeTray.IParams,
        1,
      ),
    ),
    [],
  );
});
