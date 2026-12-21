import assert from "node:assert/strict";
import { test } from "vitest";

import { FURNITURE_INPUTS } from "../../executable/cases/internal/FURNITURE_INPUTS";
import { inspectArchetypeKindRefusals } from "../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../executable/cases/internal/inspectArchetypeKindSelection";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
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
    (seed: number) => IAutoMovieModelDeclaration
  >
> = {
  single: (seed) => AutoMovieArchetypePlatformBed.create({ location: { file: "src/models/furniture/AutoMovieArchetypeBed.test.ts", line: 22, column: 21 },  kind: "single", ...FURNITURE_INPUTS.bed.single }, seed),
  double: (seed) => AutoMovieArchetypePlatformBed.create({ location: { file: "src/models/furniture/AutoMovieArchetypeBed.test.ts", line: 23, column: 21 },  kind: "double", ...FURNITURE_INPUTS.bed.double }, seed),
  mattress: (seed) => AutoMovieArchetypeMattress.create({ location: { file: "src/models/furniture/AutoMovieArchetypeBed.test.ts", line: 24, column: 23 }, ...FURNITURE_INPUTS.bed.mattress }, seed),
  hospital: (seed) => AutoMovieArchetypeHospitalBed.create({ location: { file: "src/models/furniture/AutoMovieArchetypeBed.test.ts", line: 25, column: 23 }, ...FURNITURE_INPUTS.bed.hospital }, seed),
  gurney: (seed) => AutoMovieArchetypeGurney.create({ location: { file: "src/models/furniture/AutoMovieArchetypeBed.test.ts", line: 26, column: 21 }, ...FURNITURE_INPUTS.bed.gurney }, seed),
  crib: (seed) => AutoMovieArchetypeCrib.create({ location: { file: "src/models/furniture/AutoMovieArchetypeBed.test.ts", line: 27, column: 19 }, ...FURNITURE_INPUTS.bed.crib }, seed),
  bunk: (seed) => AutoMovieArchetypeBunkBed.create({ location: { file: "src/models/furniture/AutoMovieArchetypeBed.test.ts", line: 28, column: 19 }, ...FURNITURE_INPUTS.bed.bunk }, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeBed.KINDS,
      (kind, seed) => AutoMovieArchetypeBed.create({ location: { file: "src/models/furniture/AutoMovieArchetypeBed.test.ts", line: 35, column: 23 },  kind, ...FURNITURE_INPUTS.bed[kind] }, seed),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(AutoMovieArchetypeBed.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeBed.create({ location: { file: "src/models/furniture/AutoMovieArchetypeBed.test.ts", line: 45, column: 7 },  kind, ...FURNITURE_INPUTS.bed[kind], ...dimensions }, 1),
    ),
    [],
  );
});
