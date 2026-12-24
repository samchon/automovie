import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeScissors } from "./AutoMovieArchetypeScissors";

const LOCATION = {
  file: "src/models/props/tool/AutoMovieArchetypeScissors.test.ts",
  line: 9,
  column: 1,
} as const;

describe("AutoMovieArchetypeScissors", (): void => {
  test("spans its stated length from the rings to the blades' tips, pivoting at the origin and cutting at mid-blade", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeScissors.create({ location: LOCATION }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const { length, blade } = publication.model.dimensions;
    assert.ok(length !== undefined && blade !== undefined);
    const z = archetypeExtent(reader, "z");
    assert.ok(Math.abs(z.size - length) <= 1e-12, "the stated length overall");
    assert.ok(
      Math.abs(archetypeExtent(reader, "z", ["blade-lower"]).high - blade) <=
        1e-12,
      "the blade's tip the stated blade beyond the pivot",
    );
    const pivot = publication.model.affordances.find(({ id }) => id === "pivot");
    const tip = publication.model.affordances.find(({ id }) => id === "tip");
    const cut = publication.model.affordances.find(({ id }) => id === "cut");
    assert.ok(pivot !== undefined && tip !== undefined && cut !== undefined);
    assert.equal(pivot.frame.translation.z, 0);
    assert.ok(Math.abs(tip.frame.translation.z - z.high) <= 1e-12, "the tip");
    assert.ok(
      Math.abs(cut.frame.translation.z - z.high / 2) <= 1e-12,
      "the cut at mid-blade",
    );
  });

  test("puts a finger and a thumb through the rings, the thumb's riding the pivot", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeScissors.create({ location: LOCATION, id: "shears" }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    assert.equal(publication.model.id, "shears");
    for (const [id, ring] of [
      ["fingerRing", "ring-finger"],
      ["thumbRing", "ring-thumb"],
    ] satisfies ["fingerRing" | "thumbRing", string][]) {
      const hold = publication.model.affordances.find(
        (entry) => entry.id === id,
      );
      assert.ok(hold !== undefined);
      const x = archetypeExtent(reader, "x", [ring]);
      const z = archetypeExtent(reader, "z", [ring]);
      assert.ok(
        Math.abs(hold.frame.translation.x - (x.low + x.high) / 2) <= 1e-12,
        `${id} x`,
      );
      assert.ok(
        Math.abs(hold.frame.translation.z - (z.low + z.high) / 2) <= 1e-12,
        `${id} z`,
      );
      const { ring: bore, bow } = publication.model.dimensions;
      assert.ok(bore !== undefined && bow !== undefined);
      assert.equal(hold.aperture, bore, `${id} is open to its bore`);
      assert.ok(
        Math.abs(x.size - (bore + 2 * bow)) <= 1e-12,
        `${id} has a rim round the bore`,
      );
    }
    const thumbRing = publication.model.affordances.find(
      ({ id }) => id === "thumbRing",
    );
    const fingerRing = publication.model.affordances.find(
      ({ id }) => id === "fingerRing",
    );
    assert.ok(thumbRing !== undefined && fingerRing !== undefined);
    assert.equal(thumbRing.rides, "pivot");
    assert.equal(fingerRing.rides, undefined);
  });

  test("crosses its halves, so that parting the rings parts the blades", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeScissors.create({ location: LOCATION }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const open = { pivot: [30] };
    const blade = archetypeExtent(reader, "x", ["blade-upper"]);
    const ring = archetypeExtent(reader, "x", ["ring-thumb"]);
    const opened = archetypeExtent(reader, "x", ["blade-upper"], open);
    const parted = archetypeExtent(reader, "x", ["ring-thumb"], open);
    assert.ok(opened.high > blade.high + 0.03, "the moving blade opens to +X");
    assert.ok(parted.low < ring.low - 0.03, "while its ring opens to -X");
    // The two steels lie on each other in the pivot's plane.
    assert.ok(
      Math.abs(
        archetypeExtent(reader, "y", ["blade-lower"]).high -
          archetypeExtent(reader, "y", ["blade-upper"]).low,
      ) <= 1e-12,
    );
  });
});
