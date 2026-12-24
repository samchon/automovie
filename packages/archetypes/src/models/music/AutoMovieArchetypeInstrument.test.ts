import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryTransform } from "@automovie/geometry";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { inspectArchetypeKindFaults } from "../../executable/cases/internal/inspectArchetypeKindFaults";
import { inspectArchetypeKindSelection } from "../../executable/cases/internal/inspectArchetypeKindSelection";
import { inspectArchetypeModel } from "../../executable/cases/internal/inspectArchetypeModel";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { CYMBAL_INPUTS } from "../../executable/cases/internal/CYMBAL_INPUTS";
import { DRUMSTICK_INPUTS } from "../../executable/cases/internal/DRUMSTICK_INPUTS";
import { INSTRUMENT_INPUTS } from "../../executable/cases/internal/INSTRUMENT_INPUTS";
import { VIOLIN_BOW_INPUTS } from "../../executable/cases/internal/VIOLIN_BOW_INPUTS";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeBugle } from "./AutoMovieArchetypeBugle";
import { AutoMovieArchetypeGuitar } from "./AutoMovieArchetypeGuitar";
import { AutoMovieArchetypeCymbal } from "./AutoMovieArchetypeCymbal";
import { AutoMovieArchetypeDrumstick } from "./AutoMovieArchetypeDrumstick";
import { AutoMovieArchetypeInstrument } from "./AutoMovieArchetypeInstrument";
import { AutoMovieArchetypeViolinBow } from "./AutoMovieArchetypeViolinBow";
import { AutoMovieArchetypeSideDrum } from "./AutoMovieArchetypeSideDrum";
import { AutoMovieArchetypeUprightPiano } from "./AutoMovieArchetypeUprightPiano";
import { AutoMovieArchetypeViolin } from "./AutoMovieArchetypeViolin";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";

const { INCH } = AutoMovieArchetypeUnits;
const fixtureCompiler = new AutoMovieCompiler();
afterAll(() => fixtureCompiler.close());

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeInstrument.Kind,
    (seed: number) => IAutoMovieModelDeclaration
  >
> = {
  uprightPiano: (seed) => AutoMovieArchetypeUprightPiano.create({ location: { file: "src/models/music/AutoMovieArchetypeInstrument.test.ts", line: 30, column: 27 }, ...INSTRUMENT_INPUTS.uprightPiano }, seed),
  guitar: (seed) => AutoMovieArchetypeGuitar.create({ location: { file: "src/models/music/AutoMovieArchetypeInstrument.test.ts", line: 31, column: 21 }, ...INSTRUMENT_INPUTS.guitar }, seed),
  violin: (seed) => AutoMovieArchetypeViolin.create({ location: { file: "src/models/music/AutoMovieArchetypeInstrument.test.ts", line: 32, column: 21 }, ...INSTRUMENT_INPUTS.violin }, seed),
  sideDrum: (seed) => AutoMovieArchetypeSideDrum.create({ location: { file: "src/models/music/AutoMovieArchetypeInstrument.test.ts", line: 33, column: 23 }, ...INSTRUMENT_INPUTS.sideDrum }, seed),
  bugle: (seed) => AutoMovieArchetypeBugle.create({ location: { file: "src/models/music/AutoMovieArchetypeInstrument.test.ts", line: 34, column: 20 }, ...INSTRUMENT_INPUTS.bugle }, seed),
};

describe("AutoMovieArchetypeInstrument.create", (): void => {
  test("builds each kind as that kind's own family builds it from the same seed", (): void => {
    assert.deepEqual(
      inspectArchetypeKindSelection(
        AutoMovieArchetypeInstrument.KINDS,
        (kind, seed) => AutoMovieArchetypeInstrument.create({ location: { file: "src/models/music/AutoMovieArchetypeInstrument.test.ts", line: 42, column: 25 }, ...INSTRUMENT_INPUTS[kind] }, seed),
        OWN,
      ),
      [],
    );
  });

  test("lists every kind's own producer, which builds what the selector builds", (): void => {
    assert.deepEqual(Object.keys(AutoMovieArchetypeInstrument.PRODUCERS), [...AutoMovieArchetypeInstrument.KINDS]);
    const { uprightPiano, guitar, violin, sideDrum, bugle } = AutoMovieArchetypeInstrument.PRODUCERS;
    const location = { file: "src/models/music/AutoMovieArchetypeInstrument.test.ts", line: 58, column: 24 } as const;
    assert.deepEqual(
      inspectArchetypeKindSelection(
        AutoMovieArchetypeInstrument.KINDS,
        (kind, seed) => AutoMovieArchetypeInstrument.create({ location, ...INSTRUMENT_INPUTS[kind] }, seed),
        {
          uprightPiano: (seed) => uprightPiano({ location, ...INSTRUMENT_INPUTS.uprightPiano }, seed),
          guitar: (seed) => guitar({ location, ...INSTRUMENT_INPUTS.guitar }, seed),
          violin: (seed) => violin({ location, ...INSTRUMENT_INPUTS.violin }, seed),
          sideDrum: (seed) => sideDrum({ location, ...INSTRUMENT_INPUTS.sideDrum }, seed),
          bugle: (seed) => bugle({ location, ...INSTRUMENT_INPUTS.bugle }, seed),
        },
      ),
      [],
    );
  });

  test("reports every kind's banded dimension beyond what it admits, naming it", (): void => {
    assert.deepEqual(
      inspectArchetypeKindFaults(AutoMovieArchetypeInstrument.BANDS, (kind, dimensions) =>
        AutoMovieArchetypeInstrument.create({ location: { file: "src/models/music/AutoMovieArchetypeInstrument.test.ts", line: 52, column: 9 }, ...INSTRUMENT_INPUTS[kind], ...dimensions }, 1),
      ),
      [],
    );
  });

  test("weighs each kind at its resolved mass, resolves the same instrument for the same seed and keeps an author's value", (): void => {
    for (const kind of AutoMovieArchetypeInstrument.KINDS) {
      const drawn = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeInstrument.create({ location: { file: "src/models/music/AutoMovieArchetypeInstrument.test.ts", line: 60, column: 68 }, ...INSTRUMENT_INPUTS[kind] }, 5))).model;
      assert.ok(Math.abs(drawn.properties!.mass - drawn.dimensions.mass!) <= 1e-12, kind);
      assert.deepEqual(requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeInstrument.create({ location: { file: "src/models/music/AutoMovieArchetypeInstrument.test.ts", line: 62, column: 71 }, ...INSTRUMENT_INPUTS[kind] }, 5))).model.dimensions, drawn.dimensions, kind);
    }
    const scale: number | undefined = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeInstrument.create({ location: { file: "src/models/music/AutoMovieArchetypeInstrument.test.ts", line: 64, column: 86 }, ...INSTRUMENT_INPUTS.guitar }, 2))).model.dimensions.scale;
    assert.ok(scale !== undefined, "a guitar draws its scale");
    assert.equal(requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeInstrument.create({ location: { file: "src/models/music/AutoMovieArchetypeInstrument.test.ts", line: 66, column: 65 }, ...INSTRUMENT_INPUTS.guitar, scale }, 3))).model.dimensions.scale, scale);
  });

  test("reports a dimension only another kind uses, naming it", (): void => {
    const keyHeight: number | undefined = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeInstrument.create({ location: { file: "src/models/music/AutoMovieArchetypeInstrument.test.ts", line: 70, column: 90 }, ...INSTRUMENT_INPUTS.uprightPiano }, 1))).model.dimensions.keyHeight;
    assert.ok(keyHeight !== undefined, "the piano publishes its key height");
    const params = { ...INSTRUMENT_INPUTS.guitar, keyHeight };
    const built = compiler.model.compile(AutoMovieArchetypeInstrument.create({ location: { file: "src/models/music/AutoMovieArchetypeInstrument.test.ts", line: 73, column: 42 }, ...params }, 1));
    const builtFaults = requireDrawnFaults(built);
    assert.match(JSON.stringify(builtFaults), /keyHeight/);
  });

  test("reports nonpositive authored limits and supplied guitar octave laws by name", (): void => {
    const piano = compiler.model.compile(
      AutoMovieArchetypeInstrument.create(
        { location: { file: "src/models/music/AutoMovieArchetypeInstrument.test.ts", line: 80, column: 9 }, ...INSTRUMENT_INPUTS.uprightPiano, octave: 0 },
        1,
      ),
    );
    const pianoFaults = requireDrawnFaults(piano);
    assert.ok(pianoFaults.some(({ segments }) => segments.includes("octave")));
    const bugle = compiler.model.compile(
      AutoMovieArchetypeInstrument.create(
        { location: { file: "src/models/music/AutoMovieArchetypeInstrument.test.ts", line: 88, column: 9 }, ...INSTRUMENT_INPUTS.bugle, bell: 0 },
        1,
      ),
    );
    const bugleFaults = requireDrawnFaults(bugle);
    assert.ok(bugleFaults.some(({ segments }) => segments.includes("bell")));
    const derived = { ...INSTRUMENT_INPUTS.guitar, guitarNeckReach: 0.35 };
    const guitar = compiler.model.compile(
      AutoMovieArchetypeInstrument.create(
        { location: { file: "src/models/music/AutoMovieArchetypeInstrument.test.ts", line: 97, column: 9 }, ...derived },
        1,
      ),
    );
    const guitarFaults = requireDrawnFaults(guitar);
    assert.ok(guitarFaults.some(({ segments }) => segments.includes("guitarNeckReach")));
    const inactive = { ...INSTRUMENT_INPUTS.violin, guitarNeckReach: 0.35 };
    const violin = compiler.model.compile(
      AutoMovieArchetypeInstrument.create(
        { location: { file: "src/models/music/AutoMovieArchetypeInstrument.test.ts", line: 106, column: 9 }, ...inactive },
        1,
      ),
    );
    const violinFaults = requireDrawnFaults(violin);
    assert.ok(violinFaults.some(({ segments }) => segments.includes("guitarNeckReach")));
  });
});

test("gives a cymbal, a drumstick and a bow by their own producers too", (): void => {
  const location = { file: "src/models/music/AutoMovieArchetypeInstrument.test.ts", line: 143, column: 1 };
  assert.deepEqual(
    AutoMovieArchetypeCymbal.create({ location, ...CYMBAL_INPUTS }),
    AutoMovieArchetypeInstrument.createCymbal({ location, ...CYMBAL_INPUTS }),
  );
  assert.deepEqual(
    AutoMovieArchetypeDrumstick.create({ location, ...DRUMSTICK_INPUTS }),
    AutoMovieArchetypeInstrument.createDrumstick({ location, ...DRUMSTICK_INPUTS }),
  );
  assert.deepEqual(
    AutoMovieArchetypeViolinBow.create({ location, ...VIOLIN_BOW_INPUTS }),
    AutoMovieArchetypeInstrument.createViolinBow({ location, ...VIOLIN_BOW_INPUTS }),
  );
});

describe("AutoMovieArchetypeInstrument.createCymbal", (): void => {
  const cymbal = requireArchetypeFixture(fixtureCompiler.model.compile(
    AutoMovieArchetypeInstrument.createCymbal({ location: { file: "src/models/music/AutoMovieArchetypeInstrument.test.ts", line: 117, column: 5 }, ...CYMBAL_INPUTS, id: "crash" }),
  ));
  const reader = requireArchetypeFixture(fixtureCompiler.model.prepare(cymbal, { tables: ["extent"], sites: [] }));

  test("mounts a 16-inch crash plate on the felt of a tripod's mast standing on the floor", (): void => {
    assert.ok(Math.abs(archetypeExtent(reader, "x", ["plate"]).size - 16 * INCH) <= 1e-9);
    // The plate's height is a scenic setting no source states; the mast carries it on its felt.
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
    for (const frame of [edge, bell]) assert.ok(AutoMovieGeometryTransform.axis(frame, "y").y > 1 - 1e-9);
  });

  test("keeps the shared model laws", (): void => {
    assert.deepEqual(inspectArchetypeModel(fixtureCompiler, cymbal), []);
  });
});

describe("AutoMovieArchetypeInstrument.createDrumstick", (): void => {
  const stick = requireArchetypeFixture(fixtureCompiler.model.compile(
    AutoMovieArchetypeInstrument.createDrumstick({ location: { file: "src/models/music/AutoMovieArchetypeInstrument.test.ts", line: 145, column: 5 }, ...DRUMSTICK_INPUTS }),
  ));
  const reader = requireArchetypeFixture(fixtureCompiler.model.prepare(stick, { tables: ["extent"], sites: [] }));

  test("reaches the Vic Firth 5A's 16 in from the butt at the origin along +Y, weighing 50 g", (): void => {
    const along = archetypeExtent(reader, "y");
    assert.ok(Math.abs(along.low) <= 1e-12);
    assert.ok(Math.abs(along.high - 16 * INCH) <= 1e-9);
    assert.ok(Math.abs(archetypeExtent(reader, "x", ["shaft"]).size - 0.565 * INCH) <= 1e-9);
    assert.ok(Math.abs(stick.model.properties!.mass - 0.05) <= 1e-12);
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

describe("AutoMovieArchetypeInstrument.createViolinBow", (): void => {
  const bow = requireArchetypeFixture(fixtureCompiler.model.compile(
    AutoMovieArchetypeInstrument.createViolinBow({ location: { file: "src/models/music/AutoMovieArchetypeInstrument.test.ts", line: 172, column: 5 }, ...VIOLIN_BOW_INPUTS }),
  ));
  const reader = requireArchetypeFixture(fixtureCompiler.model.prepare(bow, { tables: ["extent"], sites: [] }));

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
    for (const frame of [frog, tip]) assert.ok(AutoMovieGeometryTransform.axis(frame, "y").y < -1 + 1e-9);
    const grip: number = bow.model.affordances.find(({ id }) => id === "grip")!.frame.translation.x;
    assert.ok(grip > ribbon.low && grip - ribbon.low < 0.1);
  });

  test("keeps the shared model laws", (): void => {
    assert.deepEqual(inspectArchetypeModel(fixtureCompiler, bow), []);
  });
});
