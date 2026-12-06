import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeInstrument } from "../../music/AutoMovieArchetypeInstrument";
import { INSTRUMENT_BUILD_UNITS } from "../instrument-construction/INSTRUMENT_BUILD_UNITS";
import { sideDrumMarchingConstruction } from "./sideDrumMarchingConstruction";

const DIAMETER: number = 0.356;
const DEPTH: number = 0.305;

function drum() {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeInstrument.Affordance, AutoMovieArchetypeInstrument.Dimension>({
    material: "wood",
    name: "side drum",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeInstrument.Dimension>("sideDrum", INSTRUMENT_BUILD_UNITS, undefined),
  });
  sideDrumMarchingConstruction(builder, { diameter: DIAMETER, depth: DEPTH });
  return builder.build(5);
}

function near(actual: number, expected: number, label: string): void {
  assert(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, ${expected} expected`);
}

describe("sideDrumMarchingConstruction", (): void => {
  test("stands the shell on its bottom head, the drawn diameter across and the drawn depth high", (): void => {
    const d = drum();
    near(archetypeExtent(d, "y", ["shell"]).low, 0, "bottom head on the ground");
    near(archetypeExtent(d, "y", ["shell"]).high, DEPTH, "depth");
    near(archetypeExtent(d, "x", ["shell"]).size, DIAMETER, "diameter");
  });

  test("tops it with the batter head the sticks strike, the full head wide", (): void => {
    const head = drum().affordance("head");
    assert.deepEqual(head.frame.translation, { x: 0, y: DEPTH, z: 0 });
    assert.equal(head.width, DIAMETER);
    assert.equal(head.depth, DIAMETER);
  });

  test("hooks the sling on the shell's side at its top edge", (): void => {
    const sling = drum().affordance("sling");
    assert.equal(sling.kind, "hook");
    assert.deepEqual(sling.frame.translation, { x: DIAMETER / 2, y: DEPTH, z: 0 });
  });
});
