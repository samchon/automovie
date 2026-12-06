import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeInstrument } from "../../music/AutoMovieArchetypeInstrument";
import { INSTRUMENT_BUILD_UNITS } from "../instrument-construction/INSTRUMENT_BUILD_UNITS";
import { bugleMarchingConstruction } from "./bugleMarchingConstruction";

/** A drawn bugle, metres, and the authored tube diameter and bell depth. */
const LENGTH: number = 0.42;
const BELL: number = 0.11;
const TUBE: number = 0.013;
const FLARE: number = 0.06;

function bugle() {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeInstrument.Affordance, AutoMovieArchetypeInstrument.Dimension>({
    material: "composite",
    name: "bugle",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeInstrument.Dimension>("bugle", INSTRUMENT_BUILD_UNITS, undefined),
  });
  bugleMarchingConstruction(builder, { length: LENGTH, bell: BELL });
  return builder.build(0.3);
}

function near(actual: number, expected: number, label: string): void {
  assert(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, ${expected} expected`);
}

describe("bugleMarchingConstruction", (): void => {
  test("lays the bugle on its side, resting on the bell's rim, its drawn length along X", (): void => {
    const b = bugle();
    near(archetypeExtent(b, "y").low, 0, "on the ground");
    near(archetypeExtent(b, "y", ["bell"]).size, BELL, "bell diameter");
    near(archetypeExtent(b, "x", ["bell"]).high, LENGTH / 2, "bell's mouth at +X");
    near(archetypeExtent(b, "x", ["bell"]).size, FLARE, "bell depth");
  });

  test("runs two straight tubes a bell apart, joined by a bend at each end", (): void => {
    const b = bugle();
    for (const run of ["run-lower", "run-upper"]) {
      near(archetypeExtent(b, "y", [run]).size, TUBE, `${run} tube`);
      near(archetypeExtent(b, "x", [run]).low, -LENGTH / 2, `${run} from the back`);
      near(archetypeExtent(b, "x", [run]).high, LENGTH / 2 - FLARE, `${run} to the bell`);
    }
    const lower = archetypeExtent(b, "z", ["run-lower"]);
    const upper = archetypeExtent(b, "z", ["run-upper"]);
    near((upper.low + upper.high) / 2 - (lower.low + lower.high) / 2, BELL, "runs a bell apart");
    for (const bend of ["bend-back", "bend-front"]) {
      assert(archetypeExtent(b, "z", [bend]).low <= lower.low + 1e-9 && archetypeExtent(b, "z", [bend]).high >= upper.high - 1e-9, `${bend} joins both runs`);
    }
    near((archetypeExtent(b, "z", ["bell"]).low + archetypeExtent(b, "z", ["bell"]).high) / 2, (lower.low + lower.high) / 2, "bell on the lower run");
  });

  test("grips the upper run's middle and opens the mouthpiece toward the lips at -X", (): void => {
    const b = bugle();
    const grip = b.affordance("grip");
    near(grip.frame.translation.x, (-LENGTH / 2 + LENGTH / 2 - FLARE) / 2, "grip middle");
    near(grip.frame.translation.z, BELL / 2, "grip on the upper run");
    const mouthpiece = b.affordance("mouthpiece");
    near(mouthpiece.frame.translation.x, archetypeExtent(b, "x").low, "mouthpiece at the back");
    near(mouthpiece.frame.translation.z, BELL / 2, "mouthpiece on the upper run");
    near(AutoMovieEngineQuaternion.rotateVector(mouthpiece.frame.rotation, AutoMovieEngineVector3.create(0, 1, 0)).x, -1, "toward the lips");
  });
});
