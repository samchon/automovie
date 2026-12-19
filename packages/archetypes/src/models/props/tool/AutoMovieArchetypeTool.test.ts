import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeStagePrimingWire } from "../equipment/AutoMovieArchetypeStagePrimingWire";
import { AutoMovieArchetypeFork } from "../household/AutoMovieArchetypeFork";
import { AutoMovieArchetypeLadle } from "../household/AutoMovieArchetypeLadle";
import { AutoMovieArchetypeSpoon } from "../household/AutoMovieArchetypeSpoon";
import { AutoMovieArchetypeHammer } from "./AutoMovieArchetypeHammer";
import { AutoMovieArchetypeHandSaw } from "./AutoMovieArchetypeHandSaw";
import { AutoMovieArchetypeScrewdriver } from "./AutoMovieArchetypeScrewdriver";
import { AutoMovieArchetypeTableKnife } from "./AutoMovieArchetypeTableKnife";
import { AutoMovieArchetypeTool } from "./AutoMovieArchetypeTool";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeTool.Kind,
    (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>
  >
> = {
  hammer: (seed) => AutoMovieArchetypeHammer.create({}, seed),
  saw: (seed) => AutoMovieArchetypeHandSaw.create({}, seed),
  screwdriver: (seed) => AutoMovieArchetypeScrewdriver.create({}, seed),
  spoon: (seed) => AutoMovieArchetypeSpoon.create({}, seed),
  fork: (seed) => AutoMovieArchetypeFork.create({}, seed),
  ladle: (seed) => AutoMovieArchetypeLadle.create({}, seed),
  knife: (seed) => AutoMovieArchetypeTableKnife.create({}, seed),
  primingWire: (seed) => AutoMovieArchetypeStagePrimingWire.create({}, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeTool.KINDS,
      (kind, seed) => AutoMovieArchetypeTool.create({ kind }, seed),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(AutoMovieArchetypeTool.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeTool.create(
        { kind, ...dimensions } as AutoMovieArchetypeTool.IParams,
        1,
      ),
    ),
    [],
  );
});
