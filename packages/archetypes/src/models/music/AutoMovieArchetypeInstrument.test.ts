import { AutoMovieCoreTransform } from "@automovie/core";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../executable/cases/internal/inspectArchetypeKindSelection";
import { inspectArchetypeModel } from "../../executable/cases/internal/inspectArchetypeModel";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeBugle } from "./AutoMovieArchetypeBugle";
import { AutoMovieArchetypeGuitar } from "./AutoMovieArchetypeGuitar";
import { AutoMovieArchetypeInstrument } from "./AutoMovieArchetypeInstrument";
import { AutoMovieArchetypeSideDrum } from "./AutoMovieArchetypeSideDrum";
import { AutoMovieArchetypeUprightPiano } from "./AutoMovieArchetypeUprightPiano";
import { AutoMovieArchetypeViolin } from "./AutoMovieArchetypeViolin";

const { INCH } = AutoMovieArchetypeUnits;

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeInstrument.Kind,
    (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>
  >
> = {
  uprightPiano: (seed) => AutoMovieArchetypeUprightPiano.create({}, seed),
  guitar: (seed) => AutoMovieArchetypeGuitar.create({}, seed),
  violin: (seed) => AutoMovieArchetypeViolin.create({}, seed),
  sideDrum: (seed) => AutoMovieArchetypeSideDrum.create({}, seed),
  bugle: (seed) => AutoMovieArchetypeBugle.create({}, seed),
};

describe("AutoMovieArchetypeInstrument.create", (): void => {
  test("builds each kind as that kind's own family builds it from the same seed", (): void => {
    assert.deepEqual(
      inspectArchetypeKindSelection(
        AutoMovieArchetypeInstrument.KINDS,
        (kind, seed) => AutoMovieArchetypeInstrument.create({ kind }, seed),
        OWN,
      ),
      [],
    );
  });

  test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
    assert.deepEqual(
      inspectArchetypeKindRefusals(AutoMovieArchetypeInstrument.BANDS, (kind, dimensions) =>
        AutoMovieArchetypeInstrument.create({ kind, ...dimensions }, 1),
      ),
      [],
    );
  });
});

describe("AutoMovieArchetypeInstrument.createCymbal", (): void => {
  const cymbal = requireArchetypeFixture(AutoMovieArchetypeInstrument.createCymbal({ id: "crash" }));

  test("mounts a 16-inch crash plate 0.85 m up on a tripod standing on the floor", (): void => {
    assert.ok(Math.abs(archetypeExtent(cymbal, "x", ["plate"]).size - 16 * INCH) <= 1e-9);
    assert.ok(Math.abs(archetypeExtent(cymbal, "y", ["plate"]).high - 0.85) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(cymbal, "y").low) <= 1e-12);
    assert.equal(cymbal.id, "crash");
  });

  test("strikes the edge on the rim at -Z and the bell at the raised centre, both facing up", (): void => {
    const edge = cymbal.affordance("edge").frame;
    const bell = cymbal.affordance("bell").frame;
    assert.ok(Math.abs(edge.translation.z + 8 * INCH) <= 1e-9);
    assert.ok(Math.abs(bell.translation.x) <= 1e-12 && Math.abs(bell.translation.z) <= 1e-12);
    assert.ok(bell.translation.y > edge.translation.y);
    for (const frame of [edge, bell]) assert.ok(AutoMovieCoreTransform.axis(frame, "y").y > 1 - 1e-9);
  });

  test("keeps the shared model laws", (): void => {
    assert.deepEqual(inspectArchetypeModel(cymbal), []);
  });
});

describe("AutoMovieArchetypeInstrument.createDrumstick", (): void => {
  const stick = requireArchetypeFixture(AutoMovieArchetypeInstrument.createDrumstick());

  test("reaches the Vic Firth 5A's 16 in from the butt at the origin along +Y, weighing 50 g", (): void => {
    const along = archetypeExtent(stick, "y");
    assert.ok(Math.abs(along.low) <= 1e-12);
    assert.ok(Math.abs(along.high - 16 * INCH) <= 1e-9);
    assert.ok(Math.abs(archetypeExtent(stick, "x", ["shaft"]).size - 0.565 * INCH) <= 1e-9);
    assert.ok(Math.abs(stick.body.mass - 0.05) <= 1e-12);
  });

  test("lands the bead's +Z tangent point, held at a grip offset by the same amount", (): void => {
    const face = stick.affordance("face").frame.translation;
    const grip = stick.affordance("grip").frame.translation;
    assert.ok(Math.abs(face.z - archetypeExtent(stick, "z", ["bead"]).high) <= 1e-12);
    assert.ok(Math.abs(grip.z - face.z) <= 1e-12);
    assert.ok(grip.y < face.y);
  });

  test("keeps the shared model laws", (): void => {
    assert.deepEqual(inspectArchetypeModel(stick), []);
  });
});

describe("AutoMovieArchetypeInstrument.createViolinBow", (): void => {
  const bow = requireArchetypeFixture(AutoMovieArchetypeInstrument.createViolinBow());

  test("lies 745 mm along +X with 649 mm of hair, weighing 61 g", (): void => {
    assert.ok(Math.abs(archetypeExtent(bow, "x").size - 0.745) <= 1e-9);
    assert.ok(Math.abs(archetypeExtent(bow, "x", ["ribbon"]).size - 0.649) <= 1e-12);
    assert.ok(Math.abs(bow.body.mass - 0.061) <= 1e-12);
  });

  test("touches the string with the hair's two ends from below, held by the frog", (): void => {
    const ribbon = archetypeExtent(bow, "x", ["ribbon"]);
    const frog = bow.affordance("hairFrog").frame;
    const tip = bow.affordance("hairTip").frame;
    assert.ok(Math.abs(frog.translation.x - ribbon.low) <= 1e-12);
    assert.ok(Math.abs(tip.translation.x - ribbon.high) <= 1e-12);
    for (const frame of [frog, tip]) assert.ok(AutoMovieCoreTransform.axis(frame, "y").y < -1 + 1e-9);
    const grip: number = bow.affordance("grip").frame.translation.x;
    assert.ok(grip > ribbon.low && grip - ribbon.low < 0.1);
  });

  test("keeps the shared model laws", (): void => {
    assert.deepEqual(inspectArchetypeModel(bow), []);
  });
});
