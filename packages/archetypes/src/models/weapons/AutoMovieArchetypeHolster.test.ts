import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../executable/cases/internal/inspectArchetypeKindSelection";
import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeHolster } from "./AutoMovieArchetypeHolster";
import { AutoMovieArchetypeStageBladeCarrier } from "./AutoMovieArchetypeStageBladeCarrier";
import { AutoMovieArchetypeStageHolster } from "./AutoMovieArchetypeStageHolster";
import { AutoMovieArchetypeStagePouch } from "./AutoMovieArchetypeStagePouch";
import { AutoMovieArchetypeStageQuiver } from "./AutoMovieArchetypeStageQuiver";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeHolster.Kind,
    (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>
  >
> = {
  holster: (seed) => AutoMovieArchetypeStageHolster.create({}, seed),
  scabbard: (seed) =>
    AutoMovieArchetypeStageBladeCarrier.create({ kind: "scabbard" }, seed),
  sheath: (seed) =>
    AutoMovieArchetypeStageBladeCarrier.create({ kind: "sheath" }, seed),
  quiver: (seed) => AutoMovieArchetypeStageQuiver.create({}, seed),
  pouch: (seed) => AutoMovieArchetypeStagePouch.create({}, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeHolster.KINDS,
      (kind, seed) => AutoMovieArchetypeHolster.create({ kind }, seed),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(AutoMovieArchetypeHolster.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeHolster.create(
        { kind, ...dimensions } as AutoMovieArchetypeHolster.IParams,
        1,
      ),
    ),
    [],
  );
});
