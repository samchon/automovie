import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeInstrument } from "../../music/AutoMovieArchetypeInstrument";
import { INSTRUMENT_BUILD_UNITS } from "../instrument-construction/INSTRUMENT_BUILD_UNITS";
import { blackKeyboardConstruction } from "./blackKeyboardConstruction";
import { uprightPianoKeyboardConstruction } from "./uprightPianoKeyboardConstruction";
import type { UprightPianoKeyboardDrawn } from "./UprightPianoKeyboardDrawn";

/** A drawn upright, metres. */
const D = {
  height: 1.21,
  width: 1.52,
  depth: 0.61,
  keyHeight: 0.74,
  keyLength: 0.15,
  blackLength: 0.095,
  octave: 0.1645,
  dip: 0.01,
  blackRise: 0.012,
} satisfies UprightPianoKeyboardDrawn;
const WHITE: number = D.octave / 7;
const BACK: number = D.depth - D.keyLength;

function piano() {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeInstrument.Affordance, AutoMovieArchetypeInstrument.Dimension>({
    material: "wood",
    name: "upright",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeInstrument.Dimension>("upright", INSTRUMENT_BUILD_UNITS, undefined),
  });
  uprightPianoKeyboardConstruction(builder, D);
  return builder.build(200);
}

function near(actual: number | undefined, expected: number, label: string): void {
  assert(actual !== undefined, `${label}: undefined`);
  assert(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual}, ${expected} expected`);
}

describe("uprightPianoKeyboardConstruction", (): void => {
  test("stands the case from the floor to its height behind the keys", (): void => {
    const p = piano();
    near(archetypeExtent(p, "y", ["case"]).low, 0, "case on the floor");
    near(archetypeExtent(p, "y", ["case"]).high, D.height, "case height");
    near(archetypeExtent(p, "z", ["case"]).low, 0, "case's back");
    near(archetypeExtent(p, "z", ["case"]).high, BACK, "case's front");
    near(archetypeExtent(p, "x", ["case"]).size, D.width, "case width");
  });

  test("lays 52 white keys a seventh of an octave apart, centred, bass at -X, each on its own button", (): void => {
    const p = piano();
    const whites: number[] = [];
    for (let key: number = 1; key <= 88; ++key) if (!blackKeyboardConstruction(key)) whites.push(key);
    assert.equal(whites.length, 52);
    whites.forEach((key: number, k: number): void => {
      const site = p.affordance(`key${key}`);
      near(site.frame.translation.x, (k + 0.5 - 26) * WHITE, `key${key} across`);
      near(site.frame.translation.y, D.keyHeight, `key${key} top`);
      near(site.frame.translation.z, BACK + D.keyLength / 2, `key${key} middle`);
      assert.equal(site.travel, D.dip);
      assert.deepEqual(site.parts, [`key${key}-part`]);
      near(archetypeExtent(p, "y", [`key${key}-part`]).high, D.keyHeight, `key${key}-part top`);
      near(archetypeExtent(p, "z", [`key${key}-part`]).size, D.keyLength, `key${key}-part length`);
    });
  });

  test("sets each black key on the line between its white neighbours, raised and shorter", (): void => {
    const p = piano();
    let blacks: number = 0;
    for (let key: number = 2; key < 88; ++key) {
      if (!blackKeyboardConstruction(key)) continue;
      ++blacks;
      const at = p.affordance(`key${key}`).frame.translation;
      near(at.x, (p.affordance(`key${key - 1}`).frame.translation.x + p.affordance(`key${key + 1}`).frame.translation.x) / 2, `key${key} between its neighbours`);
      near(at.y, D.keyHeight + D.blackRise, `key${key} raised`);
      near(archetypeExtent(p, "y", [`key${key}-part`]).high, D.keyHeight + D.blackRise, `key${key}-part top`);
      near(archetypeExtent(p, "z", [`key${key}-part`]).low, BACK, `key${key}-part from the case`);
      near(archetypeExtent(p, "z", [`key${key}-part`]).size, D.blackLength, `key${key}-part length`);
    }
    assert.equal(blacks, 36);
  });

  test("rests every key on the key bed between the cheeks", (): void => {
    const p = piano();
    const bed: number = archetypeExtent(p, "y", ["key-bed"]).high;
    for (const key of [1, 2, 40, 88]) near(archetypeExtent(p, "y", [`key${key}-part`]).low, bed, `key${key} on the bed`);
    near(archetypeExtent(p, "x", ["cheek-right"]).high, archetypeExtent(p, "x", ["key-bed"]).low, "right cheek against the bed");
    near(archetypeExtent(p, "x", ["cheek-left"]).low, archetypeExtent(p, "x", ["key-bed"]).high, "left cheek against the bed");
    near(archetypeExtent(p, "x", ["cheek-left"]).high, D.width / 2, "cheeks flush with the case");
    near(archetypeExtent(p, "y", ["cheek-left"]).high, D.keyHeight + D.blackRise, "cheeks level with the black keys");
  });

  test("stands the fallboard open above the keys' back ends, a quarter turn from lying over them", (): void => {
    const p = piano();
    const lid = p.affordance("lid");
    near(lid.frame.translation.z, BACK, "hinge at the case front");
    near(archetypeExtent(p, "y", ["fallboard"]).low, lid.frame.translation.y, "board on its hinge");
    assert(lid.frame.translation.y > D.keyHeight + D.blackRise, "above the black keys");
    near(archetypeExtent(p, "y", ["fallboard"]).size, D.keyLength, "board covers the keys' length");
    near(archetypeExtent(p, "x", ["fallboard"]).size, 52 * WHITE, "board covers the keyboard");
    assert.equal(lid.travel, 90);
    assert.deepEqual(lid.parts, ["fallboard"]);
  });

  test("fits the damper pedal to the case front and spreads the key bed surface over the keyboard", (): void => {
    const p = piano();
    near(p.affordance("damperPedalHinge").frame.translation.z, BACK, "pedal at the case front");
    const keybed = p.affordance("keybed");
    near(keybed.frame.translation.y, D.keyHeight, "surface at the white tops");
    near(keybed.width,52 * WHITE, "surface width");
    near(keybed.depth,D.keyLength, "surface depth");
  });
});
