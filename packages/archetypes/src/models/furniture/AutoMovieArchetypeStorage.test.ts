import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../executable/cases/internal/inspectArchetypeKindSelection";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { AutoMovieArchetypeBookcase } from "./AutoMovieArchetypeBookcase";
import { AutoMovieArchetypeDrawerUnit } from "./AutoMovieArchetypeDrawerUnit";
import { AutoMovieArchetypeHingedCabinet } from "./AutoMovieArchetypeHingedCabinet";
import { AutoMovieArchetypeStorage } from "./AutoMovieArchetypeStorage";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeStorage.Kind,
    (seed: number) => IAutoMovieModelDeclaration
  >
> = {
  wardrobe: (seed) => AutoMovieArchetypeHingedCabinet.create({ location: { file: "src/models/furniture/AutoMovieArchetypeStorage.test.ts", line: 19, column: 23 },  kind: "wardrobe" }, seed),
  chest: (seed) => AutoMovieArchetypeDrawerUnit.create({ location: { file: "src/models/furniture/AutoMovieArchetypeStorage.test.ts", line: 20, column: 20 },  kind: "chest" }, seed),
  filingCabinet: (seed) =>
    AutoMovieArchetypeDrawerUnit.create({ location: { file: "src/models/furniture/AutoMovieArchetypeStorage.test.ts", line: 22, column: 5 },  kind: "filingCabinet" }, seed),
  locker: (seed) => AutoMovieArchetypeHingedCabinet.create({ location: { file: "src/models/furniture/AutoMovieArchetypeStorage.test.ts", line: 23, column: 21 },  kind: "locker" }, seed),
  bookcase: (seed) => AutoMovieArchetypeBookcase.create({ location: { file: "src/models/furniture/AutoMovieArchetypeStorage.test.ts", line: 24, column: 23 }, }, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeStorage.KINDS,
      (kind, seed) => AutoMovieArchetypeStorage.create({ location: { file: "src/models/furniture/AutoMovieArchetypeStorage.test.ts", line: 31, column: 23 },  kind }, seed),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(AutoMovieArchetypeStorage.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeStorage.create({ location: { file: "src/models/furniture/AutoMovieArchetypeStorage.test.ts", line: 41, column: 7 },  kind, ...dimensions }, 1),
    ),
    [],
  );
});
