import type {
  IAutoMovieModelChoice,
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IArchetypeFamily } from "./internal/IArchetypeFamily";
import { archetypeFamilyCompiler } from "./internal/archetypeFamilyCompiler";
import { listArchetypeFamilies } from "./internal/listArchetypeFamilies";

// The sweep names each kind of a family `<export>/<kind>`.
const KINDS = new Map<string, [string, IArchetypeFamily][]>();
for (const [name, family] of Object.entries(listArchetypeFamilies())) {
  const [owner, kind] = name.split("/");
  if (kind === undefined) continue;
  KINDS.set(owner!, [...(KINDS.get(owner!) ?? []), [kind, family]]);
}

/**
 * A kind's own dimensions that take their band from the read model instead of
 * the kind's `BANDS`: a walker's height is its model's handle height range, and
 * a tube's length is the range of its chosen model. A longbow takes an author's
 * brace height, which has no band, in place of its share of the length. A
 * sandbag's width follows its stack unless an author states it. A round ball is
 * stated across or once round, whichever of the two its rule measures.
 */
const MODEL_BANDED: Readonly<Record<string, readonly string[]>> = {
  "AutoMovieArchetypeBall/bowling": ["circumference"],
  "AutoMovieArchetypeBall/lacrosse": ["diameter"],
  "AutoMovieArchetypeBow/longbow": ["brace"],
  "AutoMovieArchetypeCareItem/tube": ["length"],
  "AutoMovieArchetypeMobilityAid/walker": ["height"],
  "AutoMovieArchetypeObstacle/sandbag": ["width"],
};

/** Collect every dimension declared by the active kind's draw tree. */
function declaredDimensions(draw: IAutoMovieModelDraw): Set<string> {
  const owned: Set<string> = new Set();
  addKeys(owned, draw.bands);
  addKeys(owned, draw.limits);
  visitChoices(owned, draw.choices);
  return owned;
}

function addKeys(
  owned: Set<string>,
  record: Readonly<Record<string, unknown>> | undefined,
): void {
  for (const key of Object.keys(record ?? {})) owned.add(key);
}

function visitOption(owned: Set<string>, option: IAutoMovieModelOption): void {
  addKeys(owned, option.bands);
  addKeys(owned, option.limits);
  addKeys(owned, option.figures);
  visitChoices(owned, option.choices);
}

function visitChoices(
  owned: Set<string>,
  choices: Readonly<Record<string, IAutoMovieModelChoice>> | undefined,
): void {
  for (const choice of Object.values(choices ?? {})) {
    if (choice.value !== undefined) {
      const selected: IAutoMovieModelOption | undefined =
        choice.options[choice.value];
      if (selected !== undefined) visitOption(owned, selected);
    } else {
      for (const option of Object.values(choice.options))
        visitOption(owned, option);
    }
  }
}

/**
 * A dimension that only another kind of a family has is not one the chosen kind
 * can take, so fixing it is reported rather than ignored.
 */
describe("a family reports a dimension that only another of its kinds has", (): void => {
  test.each([...KINDS])("%s", (owner: string, kinds): void => {
    const findings: string[] = [];
    for (const [kind, family] of kinds) {
      const owned: Set<string> = declaredDimensions(family.create(undefined, 1).draw);
      for (const [other, { BANDS }] of kinds)
        for (const [dimension, band] of Object.entries(BANDS)) {
          if (dimension in family.BANDS) continue;
          if (owned.has(dimension)) continue;
          if (MODEL_BANDED[`${owner}/${kind}`]?.includes(dimension)) continue;
          if (
            archetypeFamilyCompiler.model.compile(
              family.create({ [dimension]: band.minimum }, 1),
            ).success
          )
            findings.push(`${kind} takes the ${other}'s ${dimension}`);
        }
    }
    assert.deepEqual([...new Set(findings)], []);
  });
});
