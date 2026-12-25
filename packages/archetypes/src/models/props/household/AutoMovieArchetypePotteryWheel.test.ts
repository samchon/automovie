import { POTTERY_WHEEL_SIZE } from "../../../internal/handheld-accessories/POTTERY_WHEEL_SIZE";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypePotteryWheel } from "./AutoMovieArchetypePotteryWheel";

describe("AutoMovieArchetypePotteryWheel", (): void => {
  test("turns the 300 mm head at 450 mm, the clay centred on it", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypePotteryWheel.create({}),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const head = publication.model.affordances.find(({ id }) => id === "head");
    assert.ok(head !== undefined);
    assert.ok(Math.abs(head.frame.translation.y - POTTERY_WHEEL_SIZE.height) <= 1e-12);
    assert.deepEqual(head.parts, ["head"]);
    assert.ok(
      Math.abs(archetypeExtent(reader, "x", ["head"]).size - POTTERY_WHEEL_SIZE.head) <= 1e-12,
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

  test("raises and thins the wall 100 mm on a forming driven by the raise channel", (): void => {
    const declaration = AutoMovieArchetypePotteryWheel.create({
      id: "wheel",
    });
    const publication = requireArchetypeFixture(
      compiler.model.compile(declaration),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, {
        tables: ["extent", "pose"],
        sites: ["outside", "inside"],
      }),
    );
    assert.equal(publication.model.id, "wheel");
    const raise = declaration.rig?.channels?.find(({ id }) => id === "raise");
    const outside = publication.model.affordances.find(
      ({ id }) => id === "outside",
    );
    const inside = publication.model.affordances.find(
      ({ id }) => id === "inside",
    );
    assert.ok(
      raise !== undefined && outside !== undefined && inside !== undefined,
    );
    assert.equal(raise.unit, "m");
    assert.ok(declaration.formings?.some(({ id, part }) => id === "throw" && part === "wall"));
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
        archetypeExtent(reader, "y", ["wall"]).high - outside.frame.translation.y,
      ) <= 1e-12,
    );
    const raised = requireArchetypeFixture(
      reader.read({ type: "pose", state: { raise: [POTTERY_WHEEL_SIZE.rise] } }),
    );
    const raisedOut = raised.affordances.find(({ id }) => id === "outside")!;
    const raisedIn = raised.affordances.find(({ id }) => id === "inside")!;
    assert.ok(
      Math.abs(
        raisedOut.frame.translation.y - outside.frame.translation.y - POTTERY_WHEEL_SIZE.rise,
      ) <= 1e-12,
      "outside rises by the channel's full throw",
    );
    assert.ok(
      Math.abs(
        raisedIn.frame.translation.y - inside.frame.translation.y - POTTERY_WHEEL_SIZE.rise,
      ) <= 1e-12,
      "inside rises with the rim",
    );
    const rising: number = POTTERY_WHEEL_SIZE.start - POTTERY_WHEEL_SIZE.floor;
    const thinned: number =
      (POTTERY_WHEEL_SIZE.wall * rising) / (rising + POTTERY_WHEEL_SIZE.rise);
    assert.ok(
      Math.abs(
        raisedOut.frame.translation.z - raisedIn.frame.translation.z - thinned,
      ) <= 1e-12,
      "the wall thins as it grows taller",
    );
    assert.ok(
      Math.abs(
        archetypeExtent(reader, "y", ["wall"], { raise: [POTTERY_WHEEL_SIZE.rise] }).low -
          archetypeExtent(reader, "y", ["lump"]).high,
      ) <= 1e-12,
      "the wall base stays seated on the lump",
    );
  });

  test("carries a mark on the head at the distance its author states", (): void => {
    for (const mark of [0.12, 0.07]) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypePotteryWheel.create({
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
