import assert from "node:assert/strict";
import type { IAutoMovieDecodedScore } from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieIngestMidi } from "./AutoMovieIngestMidi";

describe("AutoMovieIngestMidi.read", (): void => {
  /** Big-endian bytes of `value` in `length` bytes. */
  function be(value: number, length: number): number[] {
    return Array.from({ length }, (_, i: number): number => (value >>> (8 * (length - 1 - i))) & 0xff);
  }

  /** A Standard MIDI File 1.0: the MThd chunk, then one MTrk chunk per track. */
  function file(format: number, division: number, ...tracks: number[][]): Uint8Array {
    return Uint8Array.from([
      ...[0x4d, 0x54, 0x68, 0x64], ...be(6, 4), ...be(format, 2), ...be(tracks.length, 2), ...be(division, 2),
      ...tracks.flatMap((events: number[]): number[] => [0x4d, 0x54, 0x72, 0x6b, ...be(events.length, 4), ...events]),
    ]);
  }

  /** A set-tempo meta event of `micros` microseconds per quarter note. */
  function tempo(micros: number): number[] {
    return [0xff, 0x51, 0x03, ...be(micros, 3)];
  }

  /** A delta time as a variable-length number. */
  function delta(ticks: number): number[] {
    const bytes: number[] = [ticks & 0x7f];
    for (let rest: number = ticks >>> 7; rest > 0; rest >>>= 7) bytes.unshift((rest & 0x7f) | 0x80);
    return bytes;
  }

  const END: number[] = [0x00, 0xff, 0x2f, 0x00];

  test("reads music21's MidiTrack.read doctest track: one note of 1024 ticks after a name and a bend", (): void => {
    // music21/midi/base.py MidiTrack.read: b'MTrk\x00\x00\x00\x16\x00\xff\x03\x00\x00'
    // b'\xe0\x00@\x00\x90CZ\x88\x00\x80C\x00\x88\x00\xff/\x00'.
    const track: number[] = [
      0x00, 0xff, 0x03, 0x00, 0x00, 0xe0, 0x00, 0x40, 0x00, 0x90, 0x43, 0x5a,
      0x88, 0x00, 0x80, 0x43, 0x00, 0x88, 0x00, 0xff, 0x2f, 0x00,
    ];
    assert.equal(track.length, 0x16);
    const score: IAutoMovieDecodedScore = AutoMovieIngestMidi.read(file(0, 1024, track));
    assert.deepEqual(score.notes, [
      { track: 0, channel: 0, pitch: 0x43, velocity: 0x5a, onset: 0, duration: 1024, voice: null, staff: null, fingering: null, seconds: null },
    ]);
    assert.deepEqual(score.unsupported.map(({ kind }) => kind), ["missingTempo"]);
  });

  test("times notes by seconds per quarter, as music21's testSecondsPerQuarterA, across a tempo change", (): void => {
    // testSecondsPerQuarterA: a quarter of 0.5 s gives 60 s for 120 quarters;
    // of 0.25 s, 60 s for 240. 480 ticks a quarter note.
    const division: number = 480;
    const change: number = 120 * division;
    const score: IAutoMovieDecodedScore = AutoMovieIngestMidi.read(file(1, division,
      [0x00, ...tempo(500_000), ...delta(change), ...tempo(250_000), ...END],
      [
        0x00, 0x90, 60, 100, ...delta(change), 0x80, 60, 0,
        0x00, 0x90, 62, 100, ...delta(240 * division), 0x80, 62, 0, ...END,
      ],
    ));
    assert.deepEqual(score.tempos, [
      { tick: 0, secondsPerQuarter: 0.5, second: 0 },
      { tick: change, secondsPerQuarter: 0.25, second: 60 },
    ]);
    assert.deepEqual(score.notes.map(({ pitch, seconds }) => [pitch, seconds]), [
      [60, { start: 0, end: 60 }],
      [62, { start: 60, end: 120 }],
    ]);
    assert.deepEqual(score.unsupported, []);
  });

  test("pairs note-ons with the next note-off of their pitch, as music21's getNotesFromEvents", (): void => {
    // The doctest of getNotesFromEvents: on 1 at 0, on 2 at 1, off 2 at 2, off 1
    // at 3 gives notes 0 to 3 and 1 to 2. Running status carries the second
    // and later messages, and a note-on of velocity 0 releases.
    const score: IAutoMovieDecodedScore = AutoMovieIngestMidi.read(file(0, 96, [
      0x00, ...tempo(1_000_000),
      0x00, 0x90, 60, 64, 0x01, 62, 64, 0x01, 62, 0, 0x01, 60, 0, ...END,
    ]));
    assert.deepEqual(score.notes.map(({ pitch, onset, duration }) => [pitch, onset, duration]), [
      [60, 0, 3],
      [62, 1, 1],
    ]);
    // Two note-ons of one pitch before two note-offs: music21 keeps the
    // nearest later note-off for both, so neither note is lost.
    const repeated: IAutoMovieDecodedScore = AutoMovieIngestMidi.read(file(0, 96, [
      0x00, 0x91, 64, 80, 0x01, 64, 80, 0x01, 0x81, 64, 0, 0x01, 64, 0, ...END,
    ]));
    assert.deepEqual(repeated.notes.map(({ channel, onset, duration }) => [channel, onset, duration]), [
      [1, 0, 2],
      [1, 1, 1],
    ]);
  });

  test("reads meters, keeps the last tempo set at one tick and reports a note never released", (): void => {
    const score: IAutoMovieDecodedScore = AutoMovieIngestMidi.read(file(0, 96, [
      0x00, 0xff, 0x58, 0x04, 6, 3, 24, 8,
      0x00, ...tempo(600_000), 0x00, ...tempo(400_000),
      0x00, 0x90, 70, 90, ...END,
    ]));
    assert.deepEqual(score.meters, [{ tick: 0, numerator: 6, denominator: 8 }]);
    assert.deepEqual(score.tempos, [{ tick: 0, secondsPerQuarter: 0.4, second: 0 }]);
    assert.deepEqual(score.notes, []);
    assert.deepEqual(score.unsupported, [
      { kind: "unterminatedNote", track: 0, tick: 0, reason: "pitch 70 on channel 0 has no note-off after it" },
    ]);
  });

  test("beats bars from each meter to the last release: 6/8 twice a bar, 3/4 three times", (): void => {
    // Two ticks a quarter: a 6/8 bar is 6 ticks, beating each dotted quarter
    // (music21's fast 6/8); 3/4 from tick 12 beats each quarter.
    const score: IAutoMovieDecodedScore = AutoMovieIngestMidi.read(file(0, 2, [
      0x00, 0xff, 0x58, 0x04, 6, 3, 24, 8,
      0x00, ...tempo(500_000),
      0x00, 0x90, 60, 90,
      0x0c, 0xff, 0x58, 0x04, 3, 2, 24, 8,
      0x04, 0x80, 60, 0, ...END,
    ]));
    assert.deepEqual(score.beats.map(({ tick, second, bar, beat }) => [tick, second, bar, beat]), [
      [0, 0, 0, 1], [3, 0.75, 0, 2],
      [6, 1.5, 1, 1], [9, 2.25, 1, 2],
      // The last bar ends at the release, four ticks in: two of its beats.
      [12, 3, 2, 1], [14, 3.5, 2, 2],
    ]);
  });

  test("refuses what music21 guesses at, and malformed files", (): void => {
    const cases: readonly [Uint8Array, RegExp][] = [
      [file(2, 96, END), /format 2/],
      [file(0, 0xe728, END), /SMPTE/],
      [file(0, 96, [0x00, 60, 64, ...END]), /running status/],
      [file(0, 96, [0x00, ...tempo(0), ...END]), /tempo of zero/],
      [file(0, 96, [0x80, 0x80, 0x80, 0x80, 0x00, 0x90, 60, 64]), /four bytes/],
      [file(0, 96, [0x00, 0x90, 60]), /ends inside a channel message/],
      [file(0, 96, [0x00, 0xff, 0x51, 0x03, 0x07]), /ends inside a meta event/],
      [Uint8Array.from([0x4d, 0x54, 0x72, 0x6b]), /ends inside the MThd chunk header|Expected a MThd/],
    ];
    for (const [bytes, reason] of cases) assert.throws(() => AutoMovieIngestMidi.read(bytes), reason);
  });
});
