import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeCargoPod } from "./AutoMovieArchetypeCargoPod";
import { AutoMovieArchetypeMoldedCrate } from "./AutoMovieArchetypeMoldedCrate";
import { AutoMovieArchetypePlankCoffer } from "./AutoMovieArchetypePlankCoffer";
import { AutoMovieArchetypeScenicBasket } from "./AutoMovieArchetypeScenicBasket";
import { AutoMovieArchetypeScenicContainer } from "./AutoMovieArchetypeScenicContainer";

/** The kinds built exactly as their own family builds them. */
type Whole = Exclude<AutoMovieArchetypeScenicContainer.Kind, "cargoPod">;

/** The family that builds each whole kind on its own. */
const OWN: Readonly<
  Record<Whole, (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>>
> = {
  coilBasket: (seed) => AutoMovieArchetypeScenicBasket.create({ kind: "coilBasket" }, seed),
  woodenFishBasket: (seed) =>
    AutoMovieArchetypeScenicBasket.create({ kind: "woodenFishBasket" }, seed),
  plankCoffer: (seed) => AutoMovieArchetypePlankCoffer.create({}, seed),
  moldedCrate: (seed) => AutoMovieArchetypeMoldedCrate.create({}, seed),
};

test("builds each basket, coffer and crate as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeScenicContainer.KINDS.filter(
        (kind): kind is Whole => kind !== "cargoPod",
      ),
      (kind, seed) => AutoMovieArchetypeScenicContainer.create({ kind }, seed),
      OWN,
    ),
    [],
  );
});

test("builds the cargo pod's own body and top, without the pod's mount socket", (): void => {
  for (const seed of [1, 7]) {
    const chosen = requireArchetypeFixture(
      AutoMovieArchetypeScenicContainer.create({ kind: "cargoPod" }, seed),
    );
    const own = requireArchetypeFixture(AutoMovieArchetypeCargoPod.create({}, seed));
    assert.ok(own.affordances.some(({ id }) => id === "mount"));
    assert.deepEqual(chosen.parts, own.parts);
    assert.deepEqual(chosen.body, own.body);
    assert.deepEqual(chosen.properties, own.properties);
    assert.deepEqual(
      chosen.affordances,
      own.affordances.filter(({ id }) => id !== "mount"),
    );
  }
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(
      AutoMovieArchetypeScenicContainer.BANDS,
      (kind, dimensions) => AutoMovieArchetypeScenicContainer.create({ kind, ...dimensions }, 1),
    ),
    [],
  );
});
