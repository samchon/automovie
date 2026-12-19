import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeStageAtlatl } from "../equipment/AutoMovieArchetypeStageAtlatl";
import { AutoMovieArchetypeStageSling } from "../equipment/AutoMovieArchetypeStageSling";
import { AutoMovieArchetypeStageSpongeRammer } from "../equipment/AutoMovieArchetypeStageSpongeRammer";
import { AutoMovieArchetypeStageTrailHandspike } from "../equipment/AutoMovieArchetypeStageTrailHandspike";
import { AutoMovieArchetypeStageWorm } from "../equipment/AutoMovieArchetypeStageWorm";
import { AutoMovieArchetypeBroom } from "./AutoMovieArchetypeBroom";
import { AutoMovieArchetypeFishingRod } from "./AutoMovieArchetypeFishingRod";
import { AutoMovieArchetypeForestAxe } from "./AutoMovieArchetypeForestAxe";
import { AutoMovieArchetypeLongTool } from "./AutoMovieArchetypeLongTool";
import { AutoMovieArchetypeMop } from "./AutoMovieArchetypeMop";
import { AutoMovieArchetypeShovel } from "./AutoMovieArchetypeShovel";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeLongTool.Kind,
    (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>
  >
> = {
  broom: (seed) => AutoMovieArchetypeBroom.create({}, seed),
  mop: (seed) => AutoMovieArchetypeMop.create({}, seed),
  shovel: (seed) => AutoMovieArchetypeShovel.create({}, seed),
  forestAxe: (seed) => AutoMovieArchetypeForestAxe.create({}, seed),
  fishingRod: (seed) => AutoMovieArchetypeFishingRod.create({}, seed),
  spongeRammer: (seed) => AutoMovieArchetypeStageSpongeRammer.create({}, seed),
  worm: (seed) => AutoMovieArchetypeStageWorm.create({}, seed),
  trailHandspike: (seed) =>
    AutoMovieArchetypeStageTrailHandspike.create({}, seed),
  sling: (seed) => AutoMovieArchetypeStageSling.create({}, seed),
  atlatl: (seed) => AutoMovieArchetypeStageAtlatl.create({}, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeLongTool.KINDS,
      (kind, seed) => AutoMovieArchetypeLongTool.create({ kind }, seed),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(
      AutoMovieArchetypeLongTool.BANDS,
      (kind, dimensions) =>
        AutoMovieArchetypeLongTool.create(
          { kind, ...dimensions } as AutoMovieArchetypeLongTool.IParams,
          1,
        ),
    ),
    [],
  );
});
