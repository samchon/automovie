import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { publishedParts } from "../../../executable/cases/internal/publishedParts";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypePotteryWheel } from "./AutoMovieArchetypePotteryWheel";

const LOCATION = {
  file: "src/models/props/household/AutoMovieArchetypePotteryWheel.test.ts",
  line: 10,
  column: 1,
} as const;

describe("AutoMovieArchetypePotteryWheel", (): void => {
  test("turns the 300 mm head at 450 mm, the clay centred on it", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypePotteryWheel.create({ location: LOCATION }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const head = publication.model.affordances.find(({ id }) => id === "head");
    assert.ok(head !== undefined);
    assert.ok(Math.abs(head.frame.translation.y - 0.45) <= 1e-12);
    assert.deepEqual(head.parts, ["head"]);
    assert.ok(
      Math.abs(archetypeExtent(reader, "x", ["head"]).size - 0.3) <= 1e-12,
    );
    assert.ok(
      Math.abs(archetypeExtent(reader, "y", ["head"]).high - 0.45) <= 1e-12,
    );
    assert.ok(
      Math.abs(archetypeExtent(reader, "y", ["lump"]).low - 0.45) <= 1e-12,
      "the lump sits on the head",
    );
    assert.ok(Math.abs(archetypeExtent(reader, "y", ["stand"]).low) <= 1e-12);
  });

  test("raises the wall 100 mm between the fingers outside and inside its 8 mm thickness", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypePotteryWheel.create({
          location: LOCATION,
          id: "wheel",
        }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    assert.equal(publication.model.id, "wheel");
    const raise = publication.model.affordances.find(({ id }) => id === "raise");
    const outside = publication.model.affordances.find(
      ({ id }) => id === "outside",
    );
    const inside = publication.model.affordances.find(
      ({ id }) => id === "inside",
    );
    assert.ok(
      raise !== undefined && outside !== undefined && inside !== undefined,
    );
    assert.equal(raise.travel, 0.1);
    assert.ok(raise.parts !== undefined, "the raise states what it carries");
    // The hollow wall is published as the cells of its ring.
    assert.deepEqual(
      [...raise.parts].sort(),
      publishedParts({ compiler, publication }, "wall"),
    );
    assert.equal(outside.rides, "raise");
    assert.equal(inside.rides, "raise");
    assert.ok(
      Math.abs(outside.frame.translation.z - inside.frame.translation.z - 0.008) <=
        1e-12,
    );
    assert.ok(
      Math.abs(
        outside.frame.translation.z - archetypeExtent(reader, "z", ["wall"]).high,
      ) <= 1e-12,
      "on the wall's outer face",
    );
    const out = AutoMovieGeometryQuaternion.rotateVector(
      outside.frame.rotation,
      { x: 0, y: 1, z: 0 },
    );
    const into = AutoMovieGeometryQuaternion.rotateVector(
      inside.frame.rotation,
      { x: 0, y: 1, z: 0 },
    );
    assert.ok(
      Math.abs(out.z - 1) <= 1e-12 && Math.abs(into.z + 1) <= 1e-12,
      "the fingers face each other through the wall",
    );
    assert.ok(
      Math.abs(
        archetypeExtent(reader, "y", ["wall"]).high - raise.frame.translation.y,
      ) <= 1e-12,
    );
  });

  test("carries a mark on the head at the distance its author states", (): void => {
    for (const mark of [0.12, 0.07]) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypePotteryWheel.create({
            location: LOCATION,
            fixed: { mark },
          }),
        ),
      );
      const site = publication.model.affordances.find(({ id }) => id === "mark");
      assert.ok(site !== undefined);
      assert.equal(site.rides, "head");
      assert.ok(Math.abs(site.frame.translation.x) <= 1e-12);
      assert.ok(Math.abs(site.frame.translation.y - 0.45) <= 1e-12);
      assert.ok(Math.abs(site.frame.translation.z - mark) <= 1e-12);
    }
  });
});
