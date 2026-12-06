import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";

import type { IAssignment } from "./IAssignment";
import type { Instrument } from "./Instrument";
import { compatible } from "./compatible";

/**
 * Practical spans for fingers 1 then 2 of the right hand, Parncutt et al. 1997
 * Table 2: MinPrac -5 and MaxPrac 10 semitones.
 */
describe("compatible", () => {
  const keys: Instrument = { type: "keys", prop: "piano", travel: 0.01 };
  const strings: Instrument = { type: "strings", prop: "violin" };
  const fretted: Instrument = {
    type: "fretted",
    prop: "guitar",
    strings: [],
    frets: 19,
    sound: "pluck",
  };

  test("never sounds one site twice at once", () => {
    assert.equal(compatible(keys, note("c4", 60, 1), note("c4", 60, 2)), false);
  });

  test("admits other hands and open strings without a span", () => {
    assert.equal(compatible(keys, note("c4", 60, 1), note("c6", 84, 1, "left")), true);
    assert.equal(compatible(fretted, note("e", 64, 0), note("a", 69, 4)), true);
  });

  test("lets one bowing finger hold two strings only at different seconds", () => {
    assert.equal(compatible(strings, note("a", 69, 2), note("d", 62, 2)), false);
    assert.equal(compatible(strings, note("a", 69, 2), note("d", 62, 2, "right", 1)), true);
    assert.equal(compatible(strings, note("a", 69, 2), note("d", 62, 3)), true);
  });

  test("keeps a keyboard chord inside the practical span, in finger order", () => {
    assert.equal(compatible(keys, note("c4", 60, 1), note("a#4", 70, 2)), true);
    assert.equal(compatible(keys, note("c4", 60, 1), note("b4", 71, 2)), false);
    assert.equal(compatible(keys, note("c4", 60, 2), note("d4", 62, 1)), false);
    assert.equal(compatible(keys, note("c4", 60, 2), note("d4", 62, 2)), false);
  });

  test("mirrors the interval for the left hand", () => {
    assert.equal(compatible(keys, note("c4", 60, 1, "left"), note("a#3", 50, 2, "left")), true);
    assert.equal(compatible(keys, note("c4", 60, 1, "left"), note("d4", 62, 2, "left")), false);
  });

  test("orders stopping fingers with their frets", () => {
    assert.equal(compatible(fretted, fret("e", 3, 1), fret("a", 5, 3)), true);
    assert.equal(compatible(fretted, fret("e", 5, 1), fret("a", 3, 3)), false);
    assert.equal(compatible(fretted, fret("e", 5, 1), fret("a", 5, 3)), true);
  });
});

function note(
  site: string,
  pitch: number,
  finger: number,
  side: "left" | "right" = "right",
  at: number = 0,
): IAssignment {
  return { index: 0, pitch, finger, at, release: 1, side, site };
}

function fret(site: string, value: number, finger: number): IAssignment {
  return { ...note(site, 60, finger, "left"), fret: value };
}
