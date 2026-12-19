import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeCricketBat } from "./AutoMovieArchetypeCricketBat";
import { AutoMovieArchetypeFieldHockeyStick } from "./AutoMovieArchetypeFieldHockeyStick";
import { AutoMovieArchetypeIceHockeyStick } from "./AutoMovieArchetypeIceHockeyStick";
import { AutoMovieArchetypeLacrosseCrosse } from "./AutoMovieArchetypeLacrosseCrosse";
import { AutoMovieArchetypeStick } from "./AutoMovieArchetypeStick";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeStick.Kind,
    (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>
  >
> = {
  iceHockey: (seed) => AutoMovieArchetypeIceHockeyStick.create({}, seed),
  fieldHockey: (seed) => AutoMovieArchetypeFieldHockeyStick.create({}, seed),
  lacrosse: (seed) => AutoMovieArchetypeLacrosseCrosse.create({}, seed),
  cricketBat: (seed) => AutoMovieArchetypeCricketBat.create({}, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeStick.KINDS,
      (kind, seed) => AutoMovieArchetypeStick.create({ kind }, seed),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(AutoMovieArchetypeStick.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeStick.create({ kind, ...dimensions }, 1),
    ),
    [],
  );
});
