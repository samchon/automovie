import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeInstrument } from "../../music/AutoMovieArchetypeInstrument";
import { INSTRUMENT_BUILD_UNITS } from "../instrument-construction/INSTRUMENT_BUILD_UNITS";
import { violinStringedConstruction } from "./violinStringedConstruction";

/** A drawn full-size violin, metres. */
const D = {
  bodyLength: 0.356,
  rib: 0.031,
  lowerBout: 0.206,
  waist: 0.111,
  upperBout: 0.167,
  neck: 0.138,
  neckThickness: 0.019,
  fingerboard: 0.024,
  scale: 0.327,
  bridgeHeight: 0.033,
  nutSpacing: 0.0165,
  bridgeSpacing: 0.0345,
};

function violin() {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeInstrument.Affordance, AutoMovieArchetypeInstrument.Dimension>({
    material: "wood",
    name: "violin",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeInstrument.Dimension>("violin", INSTRUMENT_BUILD_UNITS, undefined),
  });
  violinStringedConstruction(builder, D);
  return builder.build(0.4);
}

function near(actual: number | undefined, expected: number, label: string): void {
  assert(actual !== undefined, `${label}: undefined`);
  assert(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual}, ${expected} expected`);
}

describe("violinStringedConstruction", (): void => {
  test("lays the lower bout, waist and upper bout end to end from the tail to the neck's root, the ribs deep", (): void => {
    const v = violin();
    near(archetypeExtent(v, "x", ["lower-bout"]).low, -D.bodyLength, "tail");
    near(archetypeExtent(v, "x", ["lower-bout"]).high, archetypeExtent(v, "x", ["waist"]).low, "lower bout to waist");
    near(archetypeExtent(v, "x", ["waist"]).high, archetypeExtent(v, "x", ["upper-bout"]).low, "waist to upper bout");
    near(archetypeExtent(v, "x", ["upper-bout"]).high, 0, "neck's root");
    for (const [part, width] of [
      ["lower-bout", D.lowerBout],
      ["waist", D.waist],
      ["upper-bout", D.upperBout],
    ] satisfies [string, number][]) {
      near(archetypeExtent(v, "z", [part]).size, width, `${part} width`);
      near(archetypeExtent(v, "y", [part]).high, D.rib, `${part} depth`);
    }
  });

  test("runs the neck to the nut on the top, the scroll beyond", (): void => {
    const v = violin();
    near(archetypeExtent(v, "x", ["neck"]).high, D.neck, "nut");
    near(archetypeExtent(v, "y", ["neck"]).low, D.rib, "neck on the top");
    near(archetypeExtent(v, "y", ["neck"]).high, D.rib + D.neckThickness, "neck thickness");
    near(archetypeExtent(v, "x", ["scroll"]).low, D.neck, "scroll from the nut");
  });

  test("strings four from the nut, over the neck, to the bridge a string length away at its height, the E at -Z", (): void => {
    const v = violin();
    for (let k: number = 1; k <= 4; ++k) {
      const string = v.affordance(`string${k}`);
      const share: number = (k - 1) / 3 - 0.5;
      near(string.frame.translation.x, D.neck - D.scale / 2, `string${k} middle`);
      near(string.frame.translation.y, D.rib + (D.neckThickness + D.bridgeHeight) / 2, `string${k} height`);
      near(string.length,Math.hypot(D.scale, D.bridgeHeight - D.neckThickness, share * (D.bridgeSpacing - D.nutSpacing)), `string${k} length`);
    }
    assert(v.affordance("string1").frame.translation.z < 0, "the E at -Z");
  });

  test("grips the neck along its length, the neck's thickness in the hand", (): void => {
    const neck = violin().affordance("neck");
    near(neck.frame.translation.x, D.neck / 2, "neck grip middle");
    assert.equal(neck.length, D.neck);
    assert.equal(neck.aperture, D.neckThickness);
  });
});
