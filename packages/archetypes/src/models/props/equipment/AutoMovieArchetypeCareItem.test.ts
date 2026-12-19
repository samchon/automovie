import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeSqueezeTube } from "../container/AutoMovieArchetypeSqueezeTube";
import { AutoMovieArchetypeComb } from "../household/AutoMovieArchetypeComb";
import { AutoMovieArchetypeTissue } from "../household/AutoMovieArchetypeTissue";
import { AutoMovieArchetypeShavingRazor } from "../tool/AutoMovieArchetypeShavingRazor";
import { AutoMovieArchetypeCareItem } from "./AutoMovieArchetypeCareItem";
import { AutoMovieArchetypeLipstick } from "./AutoMovieArchetypeLipstick";
import { AutoMovieArchetypeToothbrush } from "./AutoMovieArchetypeToothbrush";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeCareItem.Kind,
    (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>
  >
> = {
  tissue: (seed) => AutoMovieArchetypeTissue.create({}, seed),
  comb: (seed) => AutoMovieArchetypeComb.create({}, seed),
  toothbrush: (seed) => AutoMovieArchetypeToothbrush.create({}, seed),
  tube: (seed) => AutoMovieArchetypeSqueezeTube.create({}, seed),
  razor: (seed) => AutoMovieArchetypeShavingRazor.create({}, seed),
  lipstick: (seed) => AutoMovieArchetypeLipstick.create({}, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeCareItem.KINDS,
      (kind, seed) => AutoMovieArchetypeCareItem.create({ kind }, seed),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(AutoMovieArchetypeCareItem.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeCareItem.create(
        { kind, ...dimensions } as AutoMovieArchetypeCareItem.IParams,
        1,
      ),
    ),
    [],
  );
});
