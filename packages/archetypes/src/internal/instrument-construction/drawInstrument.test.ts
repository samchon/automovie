import { AutoMovieGeometryTransform } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { CYMBAL_INPUTS } from "../../executable/cases/internal/CYMBAL_INPUTS";
import { DRUMSTICK_INPUTS } from "../../executable/cases/internal/DRUMSTICK_INPUTS";
import { VIOLIN_BOW_INPUTS } from "../../executable/cases/internal/VIOLIN_BOW_INPUTS";
import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeCymbal } from "../../models/music/AutoMovieArchetypeCymbal";
import { AutoMovieArchetypeDrumstick } from "../../models/music/AutoMovieArchetypeDrumstick";
import { AutoMovieArchetypeViolinBow } from "../../models/music/AutoMovieArchetypeViolinBow";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";

const { INCH } = AutoMovieArchetypeUnits;

describe("AutoMovieArchetypeCymbal.create", (): void => {
  const cymbal = requireArchetypeFixture(
    archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeCymbal.create({ ...CYMBAL_INPUTS, id: "crash" }),
    ),
  );
  const reader = requireArchetypeFixture(
    archetypeFamilyCompiler.model.prepare(cymbal, { tables: ["extent"], sites: [] }),
  );

  test("mounts a 16-inch crash plate on the felt of a tripod's mast standing on the floor", (): void => {
    assert.ok(Math.abs(archetypeExtent(reader, "x", ["plate"]).size - 16 * INCH) <= 1e-9);
    const felt = archetypeExtent(reader, "y", ["felt"]);
    assert.ok(Math.abs(archetypeExtent(reader, "y", ["plate"]).low - felt.high) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(reader, "y", ["mast"]).high - felt.low) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(reader, "y").low) <= 1e-12);
  });

  test("strikes the edge on the rim at -Z and the bell at the raised centre, both facing up", (): void => {
    const edge = cymbal.model.affordances.find(({ id }) => id === "edge")!.frame;
    const bell = cymbal.model.affordances.find(({ id }) => id === "bell")!.frame;
    assert.ok(Math.abs(edge.translation.z + 8 * INCH) <= 1e-9);
    assert.ok(Math.abs(bell.translation.x) <= 1e-12 && Math.abs(bell.translation.z) <= 1e-12);
    assert.ok(bell.translation.y > edge.translation.y);
    for (const frame of [edge, bell])
      assert.ok(AutoMovieGeometryTransform.axis(frame, "y").y > 1 - 1e-9);
  });
});

describe("AutoMovieArchetypeDrumstick.create", (): void => {
  const stick = requireArchetypeFixture(
    archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeDrumstick.create({ ...DRUMSTICK_INPUTS }),
    ),
  );
  const reader = requireArchetypeFixture(
    archetypeFamilyCompiler.model.prepare(stick, { tables: ["extent"], sites: [] }),
  );

  test("reaches the Vic Firth 5A's 16 in from the butt at the origin along +Y, weighing 50 g", (): void => {
    const along = archetypeExtent(reader, "y");
    assert.ok(Math.abs(along.low) <= 1e-12);
    assert.ok(Math.abs(along.high - 16 * INCH) <= 1e-9);
    assert.ok(Math.abs(archetypeExtent(reader, "x", ["shaft"]).size - 0.565 * INCH) <= 1e-9);
    assert.ok(Math.abs(stick.model.properties!.mass - DRUMSTICK_INPUTS.mass) <= 1e-12);
  });

  test("lands the bead's +Z tangent point, held round the shaft's own axis", (): void => {
    const face = stick.model.affordances.find(({ id }) => id === "face")!.frame.translation;
    const grip = stick.model.affordances.find(({ id }) => id === "grip")!.frame.translation;
    assert.ok(Math.abs(face.z - archetypeExtent(reader, "z", ["bead"]).high) <= 1e-12);
    assert.ok(Math.abs(grip.x) <= 1e-12 && Math.abs(grip.z) <= 1e-12);
    assert.ok(grip.y < face.y);
  });
});

describe("AutoMovieArchetypeViolinBow.create", (): void => {
  const bow = requireArchetypeFixture(
    archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeViolinBow.create({ ...VIOLIN_BOW_INPUTS }),
    ),
  );
  const reader = requireArchetypeFixture(
    archetypeFamilyCompiler.model.prepare(bow, { tables: ["extent"], sites: [] }),
  );

  test("lies 745 mm along +X with 649 mm of hair, weighing 61 g", (): void => {
    assert.ok(Math.abs(archetypeExtent(reader, "x").size - 0.745) <= 1e-9);
    assert.ok(Math.abs(archetypeExtent(reader, "x", ["ribbon"]).size - 0.649) <= 1e-12);
    assert.ok(Math.abs(bow.model.properties!.mass - 0.061) <= 1e-12);
  });

  test("touches the string with the hair's two ends from below, held by the frog", (): void => {
    const ribbon = archetypeExtent(reader, "x", ["ribbon"]);
    const frog = bow.model.affordances.find(({ id }) => id === "hairFrog")!.frame;
    const tip = bow.model.affordances.find(({ id }) => id === "hairTip")!.frame;
    assert.ok(Math.abs(frog.translation.x - ribbon.low) <= 1e-12);
    assert.ok(Math.abs(tip.translation.x - ribbon.high) <= 1e-12);
    for (const frame of [frog, tip])
      assert.ok(AutoMovieGeometryTransform.axis(frame, "y").y < -1 + 1e-9);
    const grip: number = bow.model.affordances.find(({ id }) => id === "grip")!.frame.translation.x;
    assert.ok(grip > ribbon.low && grip - ribbon.low < 0.1);
  });
});
