import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeWatch } from "../instrument/AutoMovieArchetypeWatch";
import { AutoMovieArchetypeCyclingHelmet } from "./AutoMovieArchetypeCyclingHelmet";
import { AutoMovieArchetypeHat } from "./AutoMovieArchetypeHat";
import { AutoMovieArchetypeSpectacles } from "./AutoMovieArchetypeSpectacles";
import { AutoMovieArchetypeWearable } from "./AutoMovieArchetypeWearable";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeWearable.Kind,
    (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>
  >
> = {
  watch: (seed) => AutoMovieArchetypeWatch.create({}, seed),
  hat: (seed) => AutoMovieArchetypeHat.create({}, seed),
  spectacles: (seed) => AutoMovieArchetypeSpectacles.create({}, seed),
  helmet: (seed) => AutoMovieArchetypeCyclingHelmet.create({}, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeWearable.KINDS,
      (kind, seed) => AutoMovieArchetypeWearable.create({ kind }, seed),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(AutoMovieArchetypeWearable.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeWearable.create(
        { kind, ...dimensions } as AutoMovieArchetypeWearable.IParams,
        1,
      ),
    ),
    [],
  );
});
