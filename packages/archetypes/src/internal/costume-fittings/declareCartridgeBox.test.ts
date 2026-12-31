import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { COSTUME_INPUTS } from "../../executable/cases/internal/COSTUME_INPUTS";
import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeModel } from "../../executable/cases/internal/inspectArchetypeModel";
import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";

describe("a cartridge box", (): void => {
  test("builds the 1841 Ordnance Manual cartridge box with twenty default places and a hinged flap", (): void => {
    const publication = requireArchetypeFixture(
      archetypeFamilyCompiler.model.compile(
        AutoMovieArchetypeHolster.create(
          { kind: "pouch", ...COSTUME_INPUTS.pouch },
          3,
        ),
      ),
    );
    const { model } = publication;
    const reader = requireArchetypeFixture(
      archetypeFamilyCompiler.model.prepare(publication, {
        tables: ["extent"],
        sites: model.affordances.map(({ id }) => id),
      }),
    );
    const boxX = archetypeExtent(reader, "x", ["box"]);
    const boxY = archetypeExtent(reader, "y", ["box"]);
    const boxZ = archetypeExtent(reader, "z", ["box"]);
    assert.ok(Math.abs(boxX.low) <= 1e-12);
    assert.ok(Math.abs(boxY.low) <= 1e-12);
    assert.ok(Math.abs(boxX.size - 1.6 * AutoMovieArchetypeUnits.INCH) <= 1e-12);
    assert.ok(Math.abs(boxY.size - 5.8 * AutoMovieArchetypeUnits.INCH) <= 1e-12);
    assert.ok(Math.abs(boxZ.size - 7.7 * AutoMovieArchetypeUnits.INCH) <= 1e-12);
    const slotIds = model.affordances
      .filter(({ id }) => id.startsWith("slot"))
      .map(({ id }) => id);
    assert.equal(slotIds.length, 20);
    const lid = model.affordances.find(({ id }) => id === "lid")!;
    assert.equal(lid.kind, "hinge");
    assert.equal(lid.travel, COSTUME_INPUTS.pouch.flapOpen);
    assert.deepEqual(inspectArchetypeModel(archetypeFamilyCompiler, publication), []);
  });

  test("takes its author's color for the leather and for the tins", (): void => {
    const { parts } = AutoMovieArchetypeHolster.create({
      kind: "pouch",
      ...COSTUME_INPUTS.pouch,
      colors: { leather: "#010203", tins: "#040506" },
    });
    for (const { id, color } of parts)
      assert.equal(color, id.startsWith("tin") ? "#040506" : "#010203", id);
  });

  test("honours custom slot count and reports invalid counts or missing flap and mass inputs", (): void => {
    const seven = requireArchetypeFixture(
      archetypeFamilyCompiler.model.compile(
        AutoMovieArchetypeHolster.create(
          { kind: "pouch", ...COSTUME_INPUTS.pouch, slots: 7 },
          3,
        ),
      ),
    );
    assert.equal(
      seven.model.affordances.filter(({ id }) => id.startsWith("slot"))
        .length,
      7,
    );
    assert.deepEqual(inspectArchetypeModel(archetypeFamilyCompiler, seven), []);

    for (const slots of [0, 21, 2.5]) {
      assert.ok(
        !archetypeFamilyCompiler.model.compile(
          AutoMovieArchetypeHolster.create({
            kind: "pouch",
            ...COSTUME_INPUTS.pouch,
            slots,
          }),
        ).success,
        `invalid pouch slots ${slots}`,
      );
    }
    assert.ok(
      !archetypeFamilyCompiler.model.compile(
        AutoMovieArchetypeHolster.create({ kind: "pouch", slots: 20 }),
      ).success,
    );
    assert.ok(
      !archetypeFamilyCompiler.model.compile(
        AutoMovieArchetypeHolster.create({
          kind: "pouch",
          ...COSTUME_INPUTS.pouch,
          flapOpen: 0,
        }),
      ).success,
    );
  });
});
