import assert from "node:assert/strict";
import { test } from "vitest";

import { SANITARY_INPUTS } from "../../executable/cases/internal/SANITARY_INPUTS";
import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";
import { AutoMovieArchetypeBathtub } from "../../models/architecture/interior/AutoMovieArchetypeBathtub";
import { AutoMovieArchetypeShower } from "../../models/architecture/interior/AutoMovieArchetypeShower";
import { AutoMovieArchetypeWashbasin } from "../../models/architecture/interior/AutoMovieArchetypeWashbasin";
import { archetypeRange } from "../test/archetypes/archetypeRange";
import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";
import { SANITARY_BANDS } from "./SANITARY_BANDS";

test("reports a washbasin of a negative width, naming the width", (): void => {
  const built = archetypeFamilyCompiler.model.compile(
    AutoMovieArchetypeWashbasin.create({ ...SANITARY_INPUTS.washbasin, width: -0.5 }, 1),
  );
  requireDrawnFaults(built);
  assert.match(JSON.stringify(built), /width/);
});

test("keeps the bath bottom below the overflow by the authored freeboard", () => {
  const bath = requireArchetypeFixture(
    archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeBathtub.create({ ...SANITARY_INPUTS.bathtub }, 4),
    ),
  ).model;
  const floor = bath.affordances.find(({ id }) => id === "bottom")!;
  const rim = bath.affordances.find(({ id }) => id === "edge")!;
  assert.ok(
    Math.abs(rim.frame.translation.y - floor.frame.translation.y - SANITARY_INPUTS.bathtub.wellDepth) < 1e-9,
  );
  assert.equal(bath.dimensions.waterDepth, 0.229);
  assert.ok(
    Math.abs(bath.properties!.mass - archetypeRange(SANITARY_BANDS.bathtub.mass!).minimum) < 1e-9,
  );
  const result = archetypeFamilyCompiler.model.compile(
    AutoMovieArchetypeBathtub.create({ wellDepth: 0.229 }, 4),
  );
  assert.ok(
    requireDrawnFaults(result).some(({ segments }) => segments.includes("wellDepth")),
  );
});

test("measures seat and control heights from the transfer shower floor", () => {
  const shower = requireArchetypeFixture(
    archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeShower.create({ ...SANITARY_INPUTS.shower, seat: 0.45, control: 1.1 }, 1),
    ),
  ).model;
  const y = (name: string) =>
    shower.affordances.find(({ id }) => id === name)!.frame.translation.y;
  assert.ok(Math.abs(y("seat") - y("top") - 0.45) < 1e-9);
  assert.ok(Math.abs(y("control") - y("top") - 1.1) < 1e-9);
});
