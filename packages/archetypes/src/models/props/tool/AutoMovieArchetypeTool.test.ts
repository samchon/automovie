import { TOOL_INPUTS } from "../../../executable/cases/internal/TOOL_INPUTS";
import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../../executable/cases/internal/inspectArchetypeKindRefusals";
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
  hammer: (seed) => AutoMovieArchetypeHammer.create({ location: { file: "src/models/props/tool/AutoMovieArchetypeTool.test.ts", line: 25, column: 21 },  ...TOOL_INPUTS.hammer }, seed),
  saw: (seed) => AutoMovieArchetypeHandSaw.create({ location: { file: "src/models/props/tool/AutoMovieArchetypeTool.test.ts", line: 26, column: 18 },  ...TOOL_INPUTS.saw }, seed),
  screwdriver: (seed) => AutoMovieArchetypeScrewdriver.create({ location: { file: "src/models/props/tool/AutoMovieArchetypeTool.test.ts", line: 27, column: 26 },  ...TOOL_INPUTS.screwdriver }, seed),
  spoon: (seed) => AutoMovieArchetypeSpoon.create({ location: { file: "src/models/props/tool/AutoMovieArchetypeTool.test.ts", line: 28, column: 20 },  ...TOOL_INPUTS.spoon }, seed),
  fork: (seed) => AutoMovieArchetypeFork.create({ location: { file: "src/models/props/tool/AutoMovieArchetypeTool.test.ts", line: 29, column: 19 },  ...TOOL_INPUTS.fork }, seed),
  ladle: (seed) => AutoMovieArchetypeLadle.create({ location: { file: "src/models/props/tool/AutoMovieArchetypeTool.test.ts", line: 30, column: 20 },  ...TOOL_INPUTS.ladle }, seed),
  knife: (seed) => AutoMovieArchetypeTableKnife.create({ location: { file: "src/models/props/tool/AutoMovieArchetypeTool.test.ts", line: 31, column: 20 },  ...TOOL_INPUTS.knife }, seed),
  primingWire: (seed) => AutoMovieArchetypeStagePrimingWire.create({ location: { file: "src/models/props/tool/AutoMovieArchetypeTool.test.ts", line: 32, column: 26 },  ...TOOL_INPUTS.primingWire }, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeTool.KINDS,
      (kind, seed) => AutoMovieArchetypeTool.create({ location: { file: "src/models/props/tool/AutoMovieArchetypeTool.test.ts", line: 39, column: 23 },  ...TOOL_INPUTS[kind] }, seed),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(AutoMovieArchetypeTool.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeTool.create({ location: { file: "src/models/props/tool/AutoMovieArchetypeTool.test.ts", line: 49, column: 7 },  ...TOOL_INPUTS[kind], ...dimensions },
        1,
      ),
    ),
    [],
  );
});
