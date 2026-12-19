import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../executable/cases/internal/inspectArchetypeKindSelection";
import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBed } from "./AutoMovieArchetypeBed";
import { AutoMovieArchetypeBunkBed } from "./AutoMovieArchetypeBunkBed";
import { AutoMovieArchetypeCrib } from "./AutoMovieArchetypeCrib";
import { AutoMovieArchetypeGurney } from "./AutoMovieArchetypeGurney";
import { AutoMovieArchetypeHospitalBed } from "./AutoMovieArchetypeHospitalBed";
import { AutoMovieArchetypeMattress } from "./AutoMovieArchetypeMattress";
import { AutoMovieArchetypePlatformBed } from "./AutoMovieArchetypePlatformBed";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeBed.Kind,
    (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>
  >
> = {
  single: (seed) => AutoMovieArchetypePlatformBed.create({ kind: "single" }, seed),
  double: (seed) => AutoMovieArchetypePlatformBed.create({ kind: "double" }, seed),
  mattress: (seed) => AutoMovieArchetypeMattress.create({}, seed),
  hospital: (seed) => AutoMovieArchetypeHospitalBed.create({}, seed),
  gurney: (seed) => AutoMovieArchetypeGurney.create({}, seed),
  crib: (seed) => AutoMovieArchetypeCrib.create({}, seed),
  bunk: (seed) => AutoMovieArchetypeBunkBed.create({}, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeBed.KINDS,
      (kind, seed) => AutoMovieArchetypeBed.create({ kind }, seed),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(AutoMovieArchetypeBed.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeBed.create(
        { kind, ...dimensions } as AutoMovieArchetypeBed.IParams,
        1,
      ),
    ),
    [],
  );
});
