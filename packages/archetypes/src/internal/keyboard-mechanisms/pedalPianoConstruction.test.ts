import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeInstrument } from "../../music/AutoMovieArchetypeInstrument";
import { INSTRUMENT_BUILD_UNITS } from "../instrument-construction/INSTRUMENT_BUILD_UNITS";
import { PIANO_PEDAL_DIMENSIONS } from "./PIANO_PEDAL_DIMENSIONS";
import { pedalPianoConstruction } from "./pedalPianoConstruction";

const FRONT: number = 0.45;

function pedal() {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeInstrument.Affordance, AutoMovieArchetypeInstrument.Dimension>({
    material: "wood",
    name: "pedal",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeInstrument.Dimension>("pedal", INSTRUMENT_BUILD_UNITS, undefined),
  });
  pedalPianoConstruction(builder, FRONT);
  return builder.build(1);
}

function near(actual: number, expected: number, label: string): void {
  assert(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual}, ${expected} expected`);
}

describe("pedalPianoConstruction", (): void => {
  test("runs the neck out of the case front to the plate, both topped at the pedal's rest height", (): void => {
    const piano = pedal();
    near(archetypeExtent(piano, "z", ["damper-pedal-neck"]).low, FRONT - PIANO_PEDAL_DIMENSIONS.thickness, "neck from inside the case");
    near(archetypeExtent(piano, "z", ["damper-pedal-plate"]).low + archetypeExtent(piano, "z", ["damper-pedal-plate"]).high, 2 * (FRONT + PIANO_PEDAL_DIMENSIONS.projection), "plate centred at its projection");
    for (const part of ["damper-pedal-neck", "damper-pedal-plate"]) {
      near(archetypeExtent(piano, "y", [part]).high, PIANO_PEDAL_DIMENSIONS.restHeight, `${part} top`);
      near(archetypeExtent(piano, "x", [part]).low + archetypeExtent(piano, "x", [part]).high, 2 * PIANO_PEDAL_DIMENSIONS.right, `${part} on the right`);
    }
    near(archetypeExtent(piano, "x", ["damper-pedal-plate"]).size, PIANO_PEDAL_DIMENSIONS.width, "plate width");
  });

  test("hinges the pedal at the case front so its full travel drops the plate's centre by the pedal's stroke", (): void => {
    const piano = pedal();
    const hinge = piano.affordance("damperPedalHinge");
    assert.deepEqual(hinge.frame.translation, { x: PIANO_PEDAL_DIMENSIONS.right, y: PIANO_PEDAL_DIMENSIONS.restHeight, z: FRONT });
    assert.deepEqual(hinge.parts, ["damper-pedal-neck", "damper-pedal-plate"]);
    near(Math.abs(AutoMovieEngineQuaternion.rotateVector(hinge.frame.rotation, AutoMovieEngineVector3.create(0, 1, 0)).x), 1, "hinge axis across X");
    const travel: number | undefined = hinge.travel;
    assert(travel !== undefined, "hinge travel");
    near(PIANO_PEDAL_DIMENSIONS.projection * Math.sin((travel * Math.PI) / 180), PIANO_PEDAL_DIMENSIONS.drop, "stroke");
  });

  test("puts the foot's pedal on the plate, riding the hinge", (): void => {
    const piano = pedal();
    const foot = piano.affordance("damperPedal");
    assert.equal(foot.kind, "pedal");
    assert.equal(foot.rides, "damperPedalHinge");
    assert.deepEqual(foot.frame.translation, { x: PIANO_PEDAL_DIMENSIONS.right, y: PIANO_PEDAL_DIMENSIONS.restHeight, z: FRONT + PIANO_PEDAL_DIMENSIONS.projection });
    assert.equal(foot.width, PIANO_PEDAL_DIMENSIONS.width);
    assert.equal(foot.depth, PIANO_PEDAL_DIMENSIONS.depth);
  });
});
