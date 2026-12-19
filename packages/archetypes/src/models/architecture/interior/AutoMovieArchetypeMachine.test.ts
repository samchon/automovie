import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeAtm } from "../structure/AutoMovieArchetypeAtm";
import { AutoMovieArchetypePayStation } from "../structure/AutoMovieArchetypePayStation";
import { AutoMovieArchetypeMachine } from "./AutoMovieArchetypeMachine";
import { AutoMovieArchetypeVendingMachine } from "./AutoMovieArchetypeVendingMachine";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeMachine.Kind,
    (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>
  >
> = {
  vendingMachine: (seed) => AutoMovieArchetypeVendingMachine.create({}, seed),
  payStation: (seed) => AutoMovieArchetypePayStation.create({}, seed),
  atm: (seed) => AutoMovieArchetypeAtm.create({}, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeMachine.KINDS,
      (kind, seed) => AutoMovieArchetypeMachine.create({ kind }, seed),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(AutoMovieArchetypeMachine.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeMachine.create(
        { kind, ...dimensions } as AutoMovieArchetypeMachine.IParams,
        1,
      ),
    ),
    [],
  );
});
