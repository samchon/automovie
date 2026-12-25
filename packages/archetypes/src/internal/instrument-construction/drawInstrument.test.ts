import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryTransform } from "@automovie/geometry";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { CYMBAL_INPUTS } from "../../executable/cases/internal/CYMBAL_INPUTS";
import { DRUMSTICK_INPUTS } from "../../executable/cases/internal/DRUMSTICK_INPUTS";
import { INSTRUMENT_INPUTS } from "../../executable/cases/internal/INSTRUMENT_INPUTS";
import { VIOLIN_BOW_INPUTS } from "../../executable/cases/internal/VIOLIN_BOW_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeModel } from "../../executable/cases/internal/inspectArchetypeModel";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeBugle } from "../../models/music/AutoMovieArchetypeBugle";
import { AutoMovieArchetypeCymbal } from "../../models/music/AutoMovieArchetypeCymbal";
import { AutoMovieArchetypeDrumstick } from "../../models/music/AutoMovieArchetypeDrumstick";
import { AutoMovieArchetypeGuitar } from "../../models/music/AutoMovieArchetypeGuitar";
import { AutoMovieArchetypeSideDrum } from "../../models/music/AutoMovieArchetypeSideDrum";
import { AutoMovieArchetypeUprightPiano } from "../../models/music/AutoMovieArchetypeUprightPiano";
import { AutoMovieArchetypeViolin } from "../../models/music/AutoMovieArchetypeViolin";
import { AutoMovieArchetypeViolinBow } from "../../models/music/AutoMovieArchetypeViolinBow";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";

const { INCH } = AutoMovieArchetypeUnits;
const fixtureCompiler = new AutoMovieCompiler();
afterAll(() => fixtureCompiler.close());

describe("instrument families", (): void => {
  test("weighs each family at its resolved mass, resolves the same instrument for the same seed and keeps an author's value", (): void => {
    const families = {
      uprightPiano: (seed: number) =>
        AutoMovieArchetypeUprightPiano.create({ ...INSTRUMENT_INPUTS.uprightPiano }, seed),
      guitar: (seed: number) =>
        AutoMovieArchetypeGuitar.create({ ...INSTRUMENT_INPUTS.guitar }, seed),
      violin: (seed: number) =>
        AutoMovieArchetypeViolin.create({ ...INSTRUMENT_INPUTS.violin }, seed),
      sideDrum: (seed: number) => AutoMovieArchetypeSideDrum.create({}, seed),
      bugle: (seed: number) =>
        AutoMovieArchetypeBugle.create({ ...INSTRUMENT_INPUTS.bugle }, seed),
    } as const;
    for (const [kind, make] of Object.entries(families)) {
      const drawn = requireArchetypeFixture(compiler.model.compile(make(5))).model;
      assert.ok(Math.abs(drawn.properties!.mass - drawn.dimensions.mass!) <= 1e-12, kind);
      assert.deepEqual(
        requireArchetypeFixture(compiler.model.compile(make(5))).model.dimensions,
        drawn.dimensions,
        kind,
      );
    }
    const scale: number | undefined = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeGuitar.create({ ...INSTRUMENT_INPUTS.guitar }, 2),
      ),
    ).model.dimensions.scale;
    assert.ok(scale !== undefined, "a guitar draws its scale");
    assert.equal(
      requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeGuitar.create({ ...INSTRUMENT_INPUTS.guitar, scale }, 3),
        ),
      ).model.dimensions.scale,
      scale,
    );
  });

  test("reports nonpositive authored limits and supplied guitar octave laws by name", (): void => {
    const piano = compiler.model.compile(
      AutoMovieArchetypeUprightPiano.create(
        { ...INSTRUMENT_INPUTS.uprightPiano, octave: 0 },
        1,
      ),
    );
    const pianoFaults = requireDrawnFaults(piano);
    assert.ok(pianoFaults.some(({ segments }) => segments.includes("octave")));
    const bugle = compiler.model.compile(
      AutoMovieArchetypeBugle.create({ ...INSTRUMENT_INPUTS.bugle, bell: 0 }, 1),
    );
    const bugleFaults = requireDrawnFaults(bugle);
    assert.ok(bugleFaults.some(({ segments }) => segments.includes("bell")));
    const derived = { ...INSTRUMENT_INPUTS.guitar, guitarNeckReach: 0.35 };
    const guitar = compiler.model.compile(AutoMovieArchetypeGuitar.create(derived, 1));
    const guitarFaults = requireDrawnFaults(guitar);
    assert.ok(guitarFaults.some(({ segments }) => segments.includes("guitarNeckReach")));
    const inactive = { ...INSTRUMENT_INPUTS.violin, guitarNeckReach: 0.35 };
    const violin = compiler.model.compile(AutoMovieArchetypeViolin.create(inactive, 1));
    const violinFaults = requireDrawnFaults(violin);
    assert.ok(violinFaults.some(({ segments }) => segments.includes("guitarNeckReach")));
  });
});

describe("AutoMovieArchetypeCymbal.create", (): void => {
  const cymbal = requireArchetypeFixture(
    fixtureCompiler.model.compile(
      AutoMovieArchetypeCymbal.create({ ...CYMBAL_INPUTS, id: "crash" }),
    ),
  );
  const reader = requireArchetypeFixture(
    fixtureCompiler.model.prepare(cymbal, { tables: ["extent"], sites: [] }),
  );

  test("mounts a 16-inch crash plate on the felt of a tripod's mast standing on the floor", (): void => {
    assert.ok(Math.abs(archetypeExtent(reader, "x", ["plate"]).size - 16 * INCH) <= 1e-9);
    const felt = archetypeExtent(reader, "y", ["felt"]);
    assert.ok(Math.abs(archetypeExtent(reader, "y", ["plate"]).low - felt.high) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(reader, "y", ["mast"]).high - felt.low) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(reader, "y").low) <= 1e-12);
    assert.equal(cymbal.model.id, "crash");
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

  test("keeps the shared model laws", (): void => {
    assert.deepEqual(inspectArchetypeModel(fixtureCompiler, cymbal), []);
  });
});

describe("AutoMovieArchetypeDrumstick.create", (): void => {
  const stick = requireArchetypeFixture(
    fixtureCompiler.model.compile(
      AutoMovieArchetypeDrumstick.create({ ...DRUMSTICK_INPUTS }),
    ),
  );
  const reader = requireArchetypeFixture(
    fixtureCompiler.model.prepare(stick, { tables: ["extent"], sites: [] }),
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

  test("keeps the shared model laws", (): void => {
    assert.deepEqual(inspectArchetypeModel(fixtureCompiler, stick), []);
  });
});

describe("AutoMovieArchetypeViolinBow.create", (): void => {
  const bow = requireArchetypeFixture(
    fixtureCompiler.model.compile(
      AutoMovieArchetypeViolinBow.create({ ...VIOLIN_BOW_INPUTS }),
    ),
  );
  const reader = requireArchetypeFixture(
    fixtureCompiler.model.prepare(bow, { tables: ["extent"], sites: [] }),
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

  test("keeps the shared model laws", (): void => {
    assert.deepEqual(inspectArchetypeModel(fixtureCompiler, bow), []);
  });
});
