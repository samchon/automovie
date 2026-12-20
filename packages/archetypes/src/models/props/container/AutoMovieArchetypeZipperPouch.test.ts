import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeZipperPouch } from "./AutoMovieArchetypeZipperPouch";

const LOCATION = {
  file: "src/models/props/container/AutoMovieArchetypeZipperPouch.test.ts",
  line: 10,
  column: 1,
} as const;

describe("AutoMovieArchetypeZipperPouch", (): void => {
  test("stops the slider against the end stops at both ends of its travel", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeZipperPouch.create({ location: LOCATION }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const zipper = publication.model.affordances.find(
      ({ id }) => id === "zipper",
    );
    assert.ok(zipper !== undefined);
    // The travel is a construction estimate no source states; the stops bound it.
    const travel: number = zipper.travel ?? 0;
    assert.ok(travel > 0);
    const stem = archetypeExtent(reader, "x", ["slider-stem"]);
    assert.ok(
      Math.abs(archetypeExtent(reader, "x", ["stop--1"]).high - stem.low) <=
        1e-12,
    );
    assert.ok(
      Math.abs(
        archetypeExtent(reader, "x", ["stop-1"]).low - (stem.high + travel),
      ) <= 1e-12,
    );
    // The slider runs from the stem's foot, on the seam's top.
    const at = zipper.frame.translation;
    assert.ok(Math.abs(at.x - (stem.low + stem.high) / 2) <= 1e-12);
    assert.ok(
      Math.abs(at.y - archetypeExtent(reader, "y", ["slider-stem"]).low) <=
        1e-12,
    );
    assert.ok(
      Math.abs(at.y - archetypeExtent(reader, "y", ["seam-end-1"]).high) <=
        1e-12,
    );
  });

  test("closes the top between the seam ends with lips that open only once the stem's rear face has passed their far edge", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeZipperPouch.create({
          location: LOCATION,
          id: "pouch",
        }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    assert.equal(publication.model.id, "pouch");
    const stem = archetypeExtent(reader, "x", ["slider-stem"]);
    const zipper = publication.model.affordances.find(
      ({ id }) => id === "zipper",
    );
    assert.ok(zipper !== undefined);
    const travel: number = zipper.travel ?? 0;
    let reach: number = archetypeExtent(reader, "x", ["seam-end--1"]).high;
    assert.ok(
      Math.abs(
        archetypeExtent(reader, "x", ["seam-end--1"]).low -
          archetypeExtent(reader, "x").low,
      ) <= 1e-12,
      "the seam starts at the pouch's end",
    );
    for (let index: number = 0; index < 4; ++index) {
      for (const side of [-1, 1]) {
        const lip = archetypeExtent(reader, "x", [`lip-${index}-${side}`]);
        assert.ok(
          Math.abs(lip.low - reach) <= 1e-12,
          `lip ${index} ${side} abuts its neighbour`,
        );
        const hinge = publication.model.affordances.find(
          ({ id }) => id === `hinge-lip-${index}-${side}`,
        );
        assert.ok(hinge !== undefined);
        const follows = hinge.follows;
        assert.equal(follows?.type, "table");
        const table = follows?.type === "table" ? follows.table : [];
        assert.deepEqual(table[0], { leader: 0, follower: 0 });
        assert.equal(table[1]?.follower, 0);
        assert.ok(
          Math.abs(stem.low + (table[1]?.leader ?? 0) - lip.high) <= 1e-12,
          "shut until the stem clears the far edge",
        );
        assert.ok(
          table.every(
            (row, k) => k === 0 || row.leader > (table[k - 1]?.leader ?? 0),
          ),
          "the table runs forward along the travel",
        );
        assert.ok(
          Math.abs((table.at(-1)?.leader ?? 0) - travel) <= 1e-12,
          "tabled to the end of the travel",
        );
      }
      reach = archetypeExtent(reader, "x", [`lip-${index}-1`]).high;
    }
    assert.ok(
      Math.abs(archetypeExtent(reader, "x", ["seam-end-1"]).low - reach) <=
        1e-12,
    );
  });

  test("pinches the tab from above and below, off the stem, riding the slider", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeZipperPouch.create({ location: LOCATION }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const tab = archetypeExtent(reader, "y", ["tab"]);
    const stem = archetypeExtent(reader, "z", ["slider-stem"]);
    for (const [id, face, normal] of [
      ["thumb", tab.high, 1],
      ["index", tab.low, -1],
    ] satisfies ["thumb" | "index", number, number][]) {
      const contact = publication.model.affordances.find(
        (entry) => entry.id === id,
      );
      assert.ok(contact !== undefined);
      assert.equal(contact.rides, "zipper");
      assert.ok(Math.abs(contact.frame.translation.y - face) <= 1e-12);
      assert.ok(
        Math.abs(
          AutoMovieGeometryQuaternion.rotateVector(contact.frame.rotation, {
            x: 0,
            y: 1,
            z: 0,
          }).y - normal,
        ) <= 1e-12,
      );
      assert.ok(contact.frame.translation.z < stem.low, "clear of the stem");
      assert.ok(
        contact.frame.translation.z >= archetypeExtent(reader, "z", ["tab"]).low,
        "on the tab",
      );
    }
  });
});
