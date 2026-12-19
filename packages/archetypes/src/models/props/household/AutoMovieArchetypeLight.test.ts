import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFireTorch } from "../equipment/AutoMovieArchetypeFireTorch";
import { AutoMovieArchetypeLantern } from "../equipment/AutoMovieArchetypeLantern";
import { AutoMovieArchetypeCandle } from "./AutoMovieArchetypeCandle";
import { AutoMovieArchetypeLight } from "./AutoMovieArchetypeLight";
import { AutoMovieArchetypePendantLamp } from "./AutoMovieArchetypePendantLamp";
import { AutoMovieArchetypeStandingLamp } from "./AutoMovieArchetypeStandingLamp";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeLight.Kind,
    (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>
  >
> = {
  candle: (seed) => AutoMovieArchetypeCandle.create({}, seed),
  fireTorch: (seed) => AutoMovieArchetypeFireTorch.create({}, seed),
  pendant: (seed) => AutoMovieArchetypePendantLamp.create({}, seed),
  tableLamp: (seed) => AutoMovieArchetypeStandingLamp.create({ kind: "tableLamp" }, seed),
  floorLamp: (seed) => AutoMovieArchetypeStandingLamp.create({ kind: "floorLamp" }, seed),
  lantern: (seed) => AutoMovieArchetypeLantern.create({}, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeLight.KINDS,
      (kind, seed) => AutoMovieArchetypeLight.create({ kind }, seed),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(AutoMovieArchetypeLight.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeLight.create({ kind, ...dimensions }, 1),
    ),
    [],
  );
});
