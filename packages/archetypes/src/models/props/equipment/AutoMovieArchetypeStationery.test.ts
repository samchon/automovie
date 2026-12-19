import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBook } from "../household/AutoMovieArchetypeBook";
import { AutoMovieArchetypeClipboard } from "./AutoMovieArchetypeClipboard";
import { AutoMovieArchetypePaper } from "./AutoMovieArchetypePaper";
import { AutoMovieArchetypePen } from "./AutoMovieArchetypePen";
import { AutoMovieArchetypeStationery } from "./AutoMovieArchetypeStationery";

/** The family that builds each kind on its own; paper and map are its formats. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeStationery.Kind,
    (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>
  >
> = {
  book: (seed) => AutoMovieArchetypeBook.create({}, seed),
  paper: (seed) => AutoMovieArchetypePaper.create({ format: "sheet" }, seed),
  pen: (seed) => AutoMovieArchetypePen.create({}, seed),
  clipboard: (seed) => AutoMovieArchetypeClipboard.create({}, seed),
  map: (seed) => AutoMovieArchetypePaper.create({ format: "foldedMap" }, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeStationery.KINDS,
      (kind, seed) => AutoMovieArchetypeStationery.create({ kind }, seed),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(AutoMovieArchetypeStationery.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeStationery.create(
        { kind, ...dimensions } as AutoMovieArchetypeStationery.IParams,
        1,
      ),
    ),
    [],
  );
});
