import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";

import type { IAssignment } from "./IAssignment";
import type { Instrument } from "./Instrument";
import { transition } from "./transition";

/**
 * Right-hand fingers 1 then 2, Parncutt et al. 1997 Table 2: relaxed span 1 to
 * 5 and comfortable span -3 to 8 semitones, one point a semitone past the
 * relaxed span with the thumb.
 */
describe("transition", () => {
  const keys: Instrument = { type: "keys", prop: "piano", travel: 0.01 };
  const strings: Instrument = { type: "strings", prop: "violin" };
  const fretted: Instrument = {
    type: "fretted",
    prop: "guitar",
    strings: [],
    frets: 19,
    sound: "pluck",
  };

  test("starts from the first note's fret, or nothing", () => {
    assert.equal(transition(fretted, undefined, { ...note(64, 1), fret: 5 }), 5);
    assert.equal(transition(keys, undefined, note(60, 1)), 0);
  });

  test("moves a fretting hand by the frets between stopped notes", () => {
    assert.equal(transition(fretted, { ...note(64, 1), fret: 7 }, { ...note(69, 2), fret: 2 }), 5);
    assert.equal(transition(fretted, { ...note(64, 0), fret: 0 }, { ...note(69, 2), fret: 9 }), 0);
  });

  test("scores a keyboard change of finger by Parncutt's span rules", () => {
    assert.equal(transition(keys, note(60, 1), note(62, 2)), 0);
    assert.equal(transition(keys, note(60, 1), note(67, 2)), 2);
  });

  test("falls back to the pitch distance otherwise", () => {
    assert.equal(transition(keys, note(60, 1), note(72, 2)), 12);
    assert.equal(transition(keys, note(60, 2), note(65, 2)), 5);
    assert.equal(transition(strings, note(69, 1), note(62, 3)), 7);
  });
});

function note(pitch: number, finger: number): IAssignment {
  return { index: 0, pitch, finger, at: 0, release: 1, side: "right", site: String(pitch) };
}
