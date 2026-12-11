import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

import { captureRefusal } from "../../../test/motions/captureRefusal";

import type { Note } from "./Note";
import { prepare as prepareAt } from "./prepare";
import { isHumanMotionAbort, type HumanMotionAbort } from "../../../human-refusal-diagnostics/humanMotionAbort";

const KEYS: IAutoMovieMotionHumanHand.IVoiceInstrument = { type: "keys", prop: "piano", travel: 0.01 };
const PLUCKED: IAutoMovieMotionHumanHand.IVoiceInstrument = {
  type: "fretted", prop: "guitar", strings: [], frets: 19, sound: "pluck",
};
const MUTED: IAutoMovieMotionHumanHand.IVoiceInstrument = { ...PLUCKED, sound: "none" };

/** A quarter-second note at half a second. */
const NOTE: Note = { pitch: 60, time: 0.5, duration: 0.25 };

function prepare(instrument: IAutoMovieMotionHumanHand.IVoiceInstrument, notes: readonly Note[]) {
  return prepareAt(instrument, notes, 0);
}

function refusal(instrument: IAutoMovieMotionHumanHand.IVoiceInstrument, notes: Note[]): HumanMotionAbort | null {
  return captureRefusal(isHumanMotionAbort, () => prepare(instrument, notes));
}

describe("prepare (hand voice timing)", () => {
  test("occupies an ordinary note from its beat to its release", () => {
    assert.deepEqual(prepare(KEYS, [NOTE]), [{ at: 0.5, release: 0.75, contact: 0.5, clear: 0.75 }]);
  });

  test("touches and clears a key at its authored attack and return", () => {
    assert.deepEqual(prepare(KEYS, [{ ...NOTE, keyTiming: { attack: 0.375, released: 1 } }]), [
      { at: 0.5, release: 0.75, contact: 0.375, clear: 1, attack: 0.375, released: 1 },
    ]);
  });

  test("stops a string at its authored stop and sounds it at the authored crossing", () => {
    assert.deepEqual(prepare(PLUCKED, [{ ...NOTE, fretTiming: { stop: 0.375, sound: 0.625, site: "nut" } }]), [
      { at: 0.5, release: 0.75, contact: 0.375, clear: 0.75, sound: 0.625, site: "nut" },
    ]);
    // A stop exactly on the beat and a crossing exactly on the beat are admitted.
    assert.deepEqual(prepare(PLUCKED, [{ ...NOTE, fretTiming: { stop: 0.5, sound: 0.5 } }]), [
      { at: 0.5, release: 0.75, contact: 0.5, clear: 0.75, sound: 0.5 },
    ]);
  });

  test("refuses timings the instrument cannot use", () => {
    assert.equal(refusal(PLUCKED, [{ ...NOTE, keyTiming: { attack: 0.375, released: 1 } }])?.axis, "notes[0].keyTiming");
    assert.equal(refusal(KEYS, [{ ...NOTE, fretTiming: { stop: 0.375 } }])?.axis, "notes[0].fretTiming");
    assert.equal(refusal(MUTED, [{ ...NOTE, fretTiming: { stop: 0.375, sound: 0.625 } }])?.axis, "notes[0].fretTiming");
  });

  test("refuses unordered key and fret times at each boundary", () => {
    // The attack must precede the beat, and the return must follow the release.
    assert.equal(refusal(KEYS, [{ ...NOTE, keyTiming: { attack: 0.5, released: 1 } }])?.axis, "notes[0].keyTiming");
    assert.equal(refusal(KEYS, [{ ...NOTE, keyTiming: { attack: 0.375, released: 0.75 } }])?.axis, "notes[0].keyTiming");
    assert.equal(refusal(KEYS, [{ ...NOTE, keyTiming: { attack: -0.125, released: 1 } }])?.axis, "notes[0].keyTiming");
    // The stop must come by the beat, and the crossing before the release.
    assert.equal(refusal(PLUCKED, [{ ...NOTE, fretTiming: { stop: 0.625 } }])?.axis, "notes[0].fretTiming");
    assert.equal(refusal(PLUCKED, [{ ...NOTE, fretTiming: { stop: 0.375, sound: 0.75 } }])?.axis, "notes[0].fretTiming");
    assert.equal(refusal(PLUCKED, [{ ...NOTE, fretTiming: { stop: 0.375, sound: 0.25 } }])?.axis, "notes[0].fretTiming");
  });

  test("refuses a note before its predecessor and a duration that does not advance the clock", () => {
    assert.equal(refusal(KEYS, [NOTE, { ...NOTE, time: 0.25 }])?.axis, "notes[1].time");
    assert.equal(refusal(KEYS, [{ ...NOTE, duration: 0 }])?.axis, "notes[0].duration");
    // 2^53 + 1 rounds back to 2^53 in binary64: the release would equal the beat.
    assert.equal(refusal(KEYS, [{ ...NOTE, time: 2 ** 53, duration: 1 }])?.axis, "notes[0].duration");
  });
});
