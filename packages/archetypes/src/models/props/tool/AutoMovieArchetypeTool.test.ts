import { TOOL_INPUTS } from "../../../executable/cases/internal/TOOL_INPUTS";
import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindFaults } from "../../../executable/cases/internal/inspectArchetypeKindFaults";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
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
    (seed: number) => IAutoMovieModelDeclaration
  >
> = {
  hammer: (seed) => AutoMovieArchetypeHammer.create({ ...TOOL_INPUTS.hammer }, seed),
  saw: (seed) => AutoMovieArchetypeHandSaw.create({ ...TOOL_INPUTS.saw }, seed),
  screwdriver: (seed) => AutoMovieArchetypeScrewdriver.create({ ...TOOL_INPUTS.screwdriver }, seed),
  spoon: (seed) => AutoMovieArchetypeSpoon.create({ ...TOOL_INPUTS.spoon }, seed),
  fork: (seed) => AutoMovieArchetypeFork.create({ ...TOOL_INPUTS.fork }, seed),
  ladle: (seed) => AutoMovieArchetypeLadle.create({ ...TOOL_INPUTS.ladle }, seed),
  knife: (seed) => AutoMovieArchetypeTableKnife.create({ ...TOOL_INPUTS.knife }, seed),
  primingWire: (seed) => AutoMovieArchetypeStagePrimingWire.create({ ...TOOL_INPUTS.primingWire }, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeTool.KINDS,
      (kind, seed) => AutoMovieArchetypeTool.create({ ...TOOL_INPUTS[kind] }, seed),
      OWN,
    ),
    [],
  );
});

test("reports every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindFaults(AutoMovieArchetypeTool.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeTool.create({ ...TOOL_INPUTS[kind], ...dimensions },
        1,
      ),
    ),
    [],
  );
});
