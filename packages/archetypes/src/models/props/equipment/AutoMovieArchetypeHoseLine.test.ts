import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeHoseLine } from "./AutoMovieArchetypeHoseLine";

describe("AutoMovieArchetypeHoseLine", (): void => {
  test("lays the line its stated length along +Z from the origin into the nozzle and its tip, the hose wrapping its bore", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeHoseLine.create({}),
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
    const flex = publication.model.affordances.find(({ id }) => id === "flex");
    assert.ok(
      nozzleSite !== undefined && tipSite !== undefined && flex !== undefined,
    );
    // The run bends behind the coupling, so that it never cuts the nozzle's wall.
    assert.ok(Math.abs(line.low) <= 1e-12, "the line starts at the origin");
    assert.ok(
      Math.abs(line.high - flex.frame.translation.z) <= 1e-12,
      "the line runs to its bend",
    );
    const coupling = archetypeExtent(reader, "z", ["lead"]);
    assert.ok(
      Math.abs(coupling.low - line.high) <= 1e-12 &&
        Math.abs(coupling.high - nozzle.low) <= 1e-12,
      "the coupling joins the bend to the nozzle",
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
        AutoMovieArchetypeHoseLine.create({ id: "line" }),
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
    assert.equal(bail.travel, 90);
    assert.deepEqual([...(bail.parts ?? [])].sort((a, b) => a.localeCompare(b)), [
      "bailArm-left",
      "bailArm-right",
      "bailBar",
    ]);
    assert.equal(bailTip.rides, "bail");
    const open = archetypeExtent(reader, "z", ["bailBar"], { bail: [90] });
    assert.ok(open.high < bail.frame.translation.z, "swung back over its hinge");
    assert.ok(
      grip.frame.translation.z + length / 2 < open.low,
      "the hand still ends behind the open bail",
    );
    assert.ok(
      archetypeExtent(reader, "y", ["bailBar"], { bail: [90] }).low >
        archetypeExtent(reader, "y", ["nozzle"]).high,
      "over the nozzle",
    );
  });

  test("bends the line behind the nozzle and backs it up round the hose on the run behind the bend", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeHoseLine.create({}),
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
      flex.frame.translation.z < archetypeExtent(reader, "z", ["nozzle"]).low,
      "behind the nozzle",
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

  test("turns the hose into a limp cord held at the coupling when matter is stated", (): void => {
    const matter = {
      stretch: null,
      bend: 0.05,
      twist: 0.02,
      damping: 0.4,
      source: "Authored for this test.",
    } as const;
    const publication = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypeHoseLine.create({ matter })),
    );
    assert.ok(!publication.model.affordances.some(({ id }) => id === "flex"));
    assert.ok(!publication.model.affordances.some(({ id }) => id === "flexPitch"));
    const yields = requireArchetypeFixture(
      compiler.model.product(publication, { type: "yields" }),
    );
    assert.ok(yields.hose && yields.hose.type === "cord");
    assert.deepEqual(yields.hose.held, ["coupling"]);
  });
});
