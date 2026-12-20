import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import { LONG_TOOL_INPUTS } from "../../../executable/cases/internal/LONG_TOOL_INPUTS";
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
const OWN = {
  broom: (seed: number) => AutoMovieArchetypeBroom.create(LONG_TOOL_INPUTS.broom, seed),
  mop: (seed: number) => AutoMovieArchetypeMop.create(LONG_TOOL_INPUTS.mop, seed),
  shovel: (seed: number) => AutoMovieArchetypeShovel.create(LONG_TOOL_INPUTS.shovel, seed),
  forestAxe: (seed: number) => AutoMovieArchetypeForestAxe.create(LONG_TOOL_INPUTS.forestAxe, seed),
  fishingRod: (seed: number) => AutoMovieArchetypeFishingRod.create(LONG_TOOL_INPUTS.fishingRod, seed),
  spongeRammer: (seed: number) => AutoMovieArchetypeStageSpongeRammer.create(LONG_TOOL_INPUTS.spongeRammer, seed),
  worm: (seed: number) => AutoMovieArchetypeStageWorm.create(LONG_TOOL_INPUTS.worm, seed),
  trailHandspike: (seed: number) =>
    AutoMovieArchetypeStageTrailHandspike.create(LONG_TOOL_INPUTS.trailHandspike, seed),
  sling: (seed: number) => AutoMovieArchetypeStageSling.create(LONG_TOOL_INPUTS.sling, seed),
  atlatl: (seed: number) => AutoMovieArchetypeStageAtlatl.create(LONG_TOOL_INPUTS.atlatl, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeLongTool.KINDS,
      (kind, seed) => AutoMovieArchetypeLongTool.create(LONG_TOOL_INPUTS[kind], seed),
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
          { ...LONG_TOOL_INPUTS[kind], ...dimensions },
          1,
        ),
    ),
    [],
  );
});
