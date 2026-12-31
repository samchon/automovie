import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { publishedParts } from "../../../executable/cases/internal/publishedParts";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeRitualProps } from "./AutoMovieArchetypeRitualProps";

test("a meditation cushion takes its author's own panel and yields where its author measured it", (): void => {
  const squeeze = {
    type: "squeeze",
    area: 0.08,
    readings: [
      { load: 100, depth: 0.015 },
      { load: 300, depth: 0.03 },
    ],
    greatest: 0.04,
    source: "Authored for this test.",
  } as const;
  const publication = requireArchetypeFixture(
    archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeRitualProps.create({
        kind: "meditationCushion",
        ...AutoMovieArchetypeRitualProps.REFERENCE.meditationCushion,
        diameter: 0.4,
        squeeze,
        build: {
          panel: [
            { at: 0, radius: 0.65 },
            { at: 0.05, radius: 0.87 },
          ],
        },
      }),
    ),
  );
  assert.ok(Math.abs(publication.model.dimensions.faceDiameter! - 0.26) <= 1e-9);
  const parts = publishedParts({ compiler: archetypeFamilyCompiler, publication }, "body");
  assert.ok(parts.length > 0);
  assert.deepEqual(
    requireArchetypeFixture(archetypeFamilyCompiler.model.product(publication, { type: "yields" })),
    Object.fromEntries(parts.map((id) => [id, squeeze])),
  );
});

test("omits both hems together and reports a fractional fringe count", () => {
  const { BUILDS, REFERENCE, create, part } = AutoMovieArchetypeRitualProps;
  const mat = (count: number) => ({
    kind: "prayerMat" as const,
    build: { tassels: { ...BUILDS.prayerMat.tassels, count } },
  });
  const plain = prepareArchetype(create({ ...REFERENCE.prayerMat, ...mat(0) }));
  assert.ok(!plain.model.parts.some(({ id }) => id.startsWith("fringe")));
  const bare = AutoMovieGeometryModel.expandPartGroups(part(mat(0)), (e) => assert.fail(e.reason));
  assert.ok(!Object.keys(bare.uses).some((id) => id.startsWith("fringe")));
  const trimmed = prepareArchetype(create({ ...REFERENCE.prayerMat, ...mat(3) }));
  assert.deepEqual(trimmed.model.parts.map(({ id }) => id).filter((id) => id.startsWith("fringe")).sort(),
    ["fringeFar", "fringeNear"]);
  const { length, width } = REFERENCE.prayerMat;
  readPartPieces(part(mat(3)), (extent) => {
    for (const [hem, side] of [["fringeNear", -1], ["fringeFar", 1]] as const) {
      const { x, z } = extent(hem);
      assert.ok(Math.abs(x.size - width) <= 1e-9, hem);
      assert.ok(Math.abs(side * (side < 0 ? z.low : z.high) - 0.53 * length) <= 1e-9, hem);
    }
  });
  assertArchetypeFault(create({ ...REFERENCE.prayerMat, ...mat(2.5) }), "A mat can lack a fringe.");
  refusePart(part(mat(2.5)), /tassels/);
});
