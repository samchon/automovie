import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeHoseLine } from "./AutoMovieArchetypeHoseLine";

const LOCATION = {
  file: "src/models/props/equipment/AutoMovieArchetypeHoseLine.test.ts",
  line: 9,
  column: 1,
} as const;

describe("AutoMovieArchetypeHoseLine", (): void => {
  test("lays the line its stated length along +Z from the origin into the nozzle and its tip, the hose wrapping its bore", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeHoseLine.create({ location: LOCATION }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    assert.equal(publication.model.id, "hose");
    const { bore, length } = publication.model.dimensions;
    assert.ok(bore !== undefined && length !== undefined);
    const nozzle = archetypeExtent(reader, "z", ["nozzle"]);
    assert.ok(Math.abs(nozzle.high - length) <= 1e-12, "the nozzle at the end");
    const line = archetypeExtent(reader, "z", ["hose"]);
    const nozzleSite = publication.model.affordances.find(
      ({ id }) => id === "nozzle",
    );
    const tipSite = publication.model.affordances.find(
      ({ id }) => id === "tip",
    );
    assert.ok(nozzleSite !== undefined && tipSite !== undefined);
    // The run bends inside the nozzle's rear, at the hand's hold.
    assert.ok(Math.abs(line.low) <= 1e-12, "the line starts at the origin");
    assert.ok(
      Math.abs(line.high - nozzleSite.frame.translation.z) <= 1e-12,
      "the line runs to the bend at the nozzle hold",
    );
    assert.ok(
      line.high > nozzle.low && line.high < nozzle.high,
      "the bend lies inside the nozzle's run",
    );
    assert.ok(
      Math.abs(tipSite.frame.translation.z - length) <= 1e-12,
      "the tip",
    );
    assert.ok(
      archetypeExtent(reader, "x", ["hose"]).size > bore,
      "the hose wraps its bore",
    );
  });

  test("holds the nozzle over its rear, the hand ending clear behind the bail it swings", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeHoseLine.create({ location: LOCATION, id: "line" }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    assert.equal(publication.model.id, "line");
    const grip = publication.model.affordances.find(
      ({ id }) => id === "nozzle",
    );
    const bail = publication.model.affordances.find(({ id }) => id === "bail");
    const bailTip = publication.model.affordances.find(
      ({ id }) => id === "bailTip",
    );
    assert.ok(
      grip !== undefined && bail !== undefined && bailTip !== undefined,
    );
    const length: number = grip.length ?? 0;
    assert.ok(
      Math.abs(
        grip.frame.translation.z -
          length / 2 -
          archetypeExtent(reader, "z", ["nozzle"]).low,
      ) <= 1e-12,
      "from the nozzle's rear",
    );
    assert.ok(
      grip.frame.translation.z + length / 2 <
        archetypeExtent(reader, "z", ["bailBar"]).low,
      "clear behind the bail",
    );
    assert.ok((bail.travel ?? 0) > 0, "the bail swings");
    assert.deepEqual(bail.parts, ["bailBar"]);
    assert.equal(bailTip.rides, "bail");
  });

  test("bends the line at the nozzle hold and backs it up round the hose on the run behind the nozzle", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeHoseLine.create({ location: LOCATION }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const flex = publication.model.affordances.find(({ id }) => id === "flex");
    const nozzleSite = publication.model.affordances.find(
      ({ id }) => id === "nozzle",
    );
    const flexPitch = publication.model.affordances.find(
      ({ id }) => id === "flexPitch",
    );
    const backup = publication.model.affordances.find(
      ({ id }) => id === "backup",
    );
    assert.ok(
      flex !== undefined &&
        nozzleSite !== undefined &&
        flexPitch !== undefined &&
        backup !== undefined,
    );
    const hold: number = nozzleSite.frame.translation.z;
    assert.ok(
      Math.abs(flex.frame.translation.z - hold) <= 1e-12,
      "at the nozzle hold",
    );
    assert.ok((flex.travel ?? 0) > 0, "the line bends");
    assert.equal(flexPitch.rides, "flex");
    assert.equal(backup.rides, "flexPitch");
    assert.ok(backup.frame.translation.z < hold, "behind the nozzle");
    const run = archetypeExtent(reader, "z", ["hose"]);
    const reach: number = (backup.length ?? 0) / 2;
    assert.ok(
      backup.frame.translation.z - reach >= run.low &&
        backup.frame.translation.z + reach <= run.high,
      "on the run",
    );
    assert.ok(
      Math.abs(
        (backup.aperture ?? 0) - archetypeExtent(reader, "x", ["hose"]).size,
      ) <= 1e-12,
      "round the hose",
    );
  });
});
