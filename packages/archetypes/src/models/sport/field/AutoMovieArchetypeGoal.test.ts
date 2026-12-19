import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBasketballHoop } from "../court/AutoMovieArchetypeBasketballHoop";
import { AutoMovieArchetypeTennisNet } from "../court/AutoMovieArchetypeTennisNet";
import { AutoMovieArchetypeVolleyballNet } from "../court/AutoMovieArchetypeVolleyballNet";
import { AutoMovieArchetypeFieldGoal } from "./AutoMovieArchetypeFieldGoal";
import { AutoMovieArchetypeGoal } from "./AutoMovieArchetypeGoal";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeGoal.Kind,
    (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>
  >
> = {
  footballGoal: (seed) => AutoMovieArchetypeFieldGoal.create({ kind: "footballGoal" }, seed),
  fieldHockeyGoal: (seed) =>
    AutoMovieArchetypeFieldGoal.create({ kind: "fieldHockeyGoal" }, seed),
  iceHockeyGoal: (seed) => AutoMovieArchetypeFieldGoal.create({ kind: "iceHockeyGoal" }, seed),
  lacrosseGoal: (seed) => AutoMovieArchetypeFieldGoal.create({ kind: "lacrosseGoal" }, seed),
  handballGoal: (seed) => AutoMovieArchetypeFieldGoal.create({ kind: "handballGoal" }, seed),
  basketballHoop: (seed) => AutoMovieArchetypeBasketballHoop.create({}, seed),
  volleyballNet: (seed) => AutoMovieArchetypeVolleyballNet.create({}, seed),
  tennisNet: (seed) => AutoMovieArchetypeTennisNet.create({}, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeGoal.KINDS,
      (kind, seed) => AutoMovieArchetypeGoal.create({ kind }, seed),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(AutoMovieArchetypeGoal.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeGoal.create(
        { kind, ...dimensions } as AutoMovieArchetypeGoal.IParams,
        1,
      ),
    ),
    [],
  );
});
