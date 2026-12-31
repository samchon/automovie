import assert from "node:assert/strict";
import type {
  IAutoMovieDecodedScore,
  IAutoMovieScore,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieIngestMidi } from "./AutoMovieIngestMidi";

describe("AutoMovieIngestMidi", (): void => {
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

  test("states a meter once that several tracks of one piece repeat", (): void => {
    const three: number[] = [0x00, 0xff, 0x58, 0x04, 3, 2, 24, 8];
    const two: number[] = [0x00, 0xff, 0x58, 0x04, 2, 2, 24, 8];
    const sounded: number[] = [0x00, 0x90, 60, 90, 0x60, 0x80, 60, 0, ...END];
    const stated = (score: IAutoMovieDecodedScore): number[][] =>
      score.meters.map(({ tick, numerator, denominator }) => [tick, numerator, denominator]);

    const shared: IAutoMovieDecodedScore = AutoMovieIngestMidi.read(file(1, 96,
      [...three, 0x00, ...tempo(500_000), ...END],
      [...three, ...sounded],
      [...three, ...END],
    ));
    assert.deepEqual(stated(shared), [[0, 3, 4]]);

    // Another meter at the same tick is no repeat, and neither is the return.
    const changed: IAutoMovieDecodedScore = AutoMovieIngestMidi.read(file(1, 96,
      [...three, 0x00, ...tempo(500_000), ...END],
      [...two, ...sounded],
      [...three, ...END],
    ));
    assert.deepEqual(stated(changed), [[0, 3, 4], [0, 2, 4], [0, 3, 4]]);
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

  test("counts seconds by a time code whatever the tempo says, and beats by the tempo", (): void => {
    // 25 frames of 40 ticks: 1,000 ticks a second. A quarter lasts 0.5 s, then 0.25 s.
    const [score]: IAutoMovieScore[] = AutoMovieIngestMidi.decode(file(0, 0xe728, [
      0x00, ...tempo(500_000), 0x00, 0xff, 0x58, 0x04, 2, 2, 24, 8,
      ...delta(1500), 0x90, 60, 64, 0x00, ...tempo(250_000), ...delta(500), 0x80, 60, 0, ...END,
    ]));
    assert.deepEqual(score!.clock, { type: "second", numerator: 1000, denominator: 1 });
    assert.deepEqual(score!.notes[0]!.seconds, { start: 1.5, end: 2 });
    assert.deepEqual(
      score!.beats.map(({ tick, bar, beat }) => [tick, bar, beat]),
      [[0, 0, 1], [500, 0, 2], [1000, 1, 1], [1500, 1, 2], [1750, 2, 1]],
    );
    // Drop-frame code: 100 ticks in each of 30000/1001 frames.
    const [drop]: IAutoMovieScore[] = AutoMovieIngestMidi.decode(file(0, 0xe364, [
      ...delta(3000), 0x90, 60, 64, 0x01, 0x80, 60, 0, ...END,
    ]));
    assert.equal(drop!.notes[0]!.seconds!.start, 1.001);
  });

  test("reads each track of format 2 as a piece with its own tempo", (): void => {
    const piece = (micros: number, key: number): number[] => [
      0x00, ...tempo(micros), 0x00, 0x90, key, 64, 0x60, 0x80, key, 0, ...END,
    ];
    const scores: IAutoMovieScore[] = AutoMovieIngestMidi.decode(
      file(2, 96, piece(500_000, 60), piece(250_000, 62), piece(1_000_000, 64)),
    );
    assert.deepEqual(
      scores.map(({ notes }): unknown => notes.map(({ pitch, seconds }) => [pitch, seconds!.end])),
      [[[60, 0.5]], [[62, 0.25]], [[64, 1]]],
    );
  });

  test("skips a chunk of another type and the unknown end of a longer header", (): void => {
    const plain: Uint8Array = file(0, 96, [0x00, 0x90, 60, 64, 0x60, 0x80, 60, 0, ...END]);
    const extended: Uint8Array = Uint8Array.from([
      ...plain.subarray(0, 4), ...be(8, 4), ...plain.subarray(8, 14), 0, 0,
      ...[0x58, 0x46, 0x49, 0x48], ...be(3, 4), 1, 2, 3, ...plain.subarray(14),
    ]);
    assert.deepEqual(AutoMovieIngestMidi.decode(extended), AutoMovieIngestMidi.decode(plain));
  });

  test("beats 6/4 by its counts and says that three of them may make one", (): void => {
    const bytes: Uint8Array = file(0, 1, [
      0x00, ...tempo(500_000), 0x00, 0xff, 0x58, 0x04, 6, 2, 24, 8,
      0x00, 0x90, 60, 64, 0x06, 0x80, 60, 0, ...END,
    ]);
    const open: IAutoMovieDecodedScore = AutoMovieIngestMidi.read(bytes);
    assert.equal(open.beats.length, 6);
    assert.deepEqual(open.unsupported.map(({ kind }) => kind), ["meter"]);
    const chosen: IAutoMovieDecodedScore = AutoMovieIngestMidi.read(bytes, {
      grouping: (): "compound" => "compound",
    });
    assert.deepEqual(chosen.beats.map(({ tick }) => tick), [0, 3]);
    assert.deepEqual(chosen.unsupported, []);
  });

  /** One note of a key over 96 ticks. */
  const one = (key: number): number[] => [0x00, 0x90, key, 64, 0x60, 0x80, key, 0];

  test("keeps a track up to the event that cannot be read and tells it", (): void => {
    const cases: readonly (readonly number[])[] = [
      // Running status after a text event, which cancels it.
      [0x00, 0xff, 0x01, 0x00, 0x00, 62, 64],
      // A delta time of five bytes.
      [0x80, 0x80, 0x80, 0x80, 0x00, 0x90, 62, 64],
      // A message, a tempo and a system exclusive event that are cut off.
      [0x00, 0x90, 62],
      [0x00, 0xff, 0x51, 0x03, 0x07],
      [0x00, 0xf0, 0x05, 0x01],
      // A message of the wire and a data byte above 0x7f.
      [0x00, 0xf8],
      [0x00, 0x90, 62, 0x80],
      // A tempo of zero, which is ignored alone.
      [0x00, ...tempo(0), ...END],
    ];
    for (const events of cases) {
      const score: AutoMovieIngestMidi.IKeyedScore = AutoMovieIngestMidi.read(file(0, 96, [...one(60), ...events]));
      assert.deepEqual(score.notes.map(({ pitch, onset, duration }) => [pitch, onset, duration]), [[60, 0, 96]]);
      assert.deepEqual(score.findings!.map(({ path }): string => path), ["track[0]"]);
    }
  });

  test("reads every other track of a file with a broken one", (): void => {
    const score: AutoMovieIngestMidi.IKeyedScore = AutoMovieIngestMidi.read(
      file(1, 96, [0x00, 60, 64], [...one(62), ...END]),
    );
    assert.deepEqual(score.notes.map(({ track, pitch }) => [track, pitch]), [[1, 62]]);
    assert.deepEqual(score.findings!.map(({ path }): string => path), ["track[0]"]);
  });

  test("goes on past a wrong header and a file that is cut off", (): void => {
    const plain: Uint8Array = file(1, 96, [...one(60), ...END]);
    const notes: unknown = AutoMovieIngestMidi.read(plain).notes;
    // Format 3 is read as 1.
    const strange: AutoMovieIngestMidi.IKeyedScore = AutoMovieIngestMidi.read(file(3, 96, [...one(60), ...END]));
    assert.deepEqual([strange.notes, strange.findings!.map(({ path }): string => path)], [notes, ["MThd"]]);
    // Two tracks are stated and one is there.
    const fewer: Uint8Array = plain.slice();
    fewer[11] = 2;
    const short: AutoMovieIngestMidi.IKeyedScore = AutoMovieIngestMidi.read(fewer);
    assert.deepEqual([short.notes, short.findings!.map(({ path }): string => path)], [notes, ["MThd"]]);
    // Without its end event the track still holds the note.
    const cut: AutoMovieIngestMidi.IKeyedScore = AutoMovieIngestMidi.read(plain.subarray(0, -4));
    assert.deepEqual([cut.notes, cut.findings!.map(({ path }): string => path)], [notes, ["track[0]"]]);
    // A header alone is an empty piece.
    const empty: AutoMovieIngestMidi.IKeyedScore = AutoMovieIngestMidi.read(plain.subarray(0, 14));
    assert.deepEqual([empty.notes, empty.findings!.map(({ path }): string => path)], [[], ["MThd"]]);
  });

  test("reads the first piece of format 2 and a time code on quarter notes of one second", (): void => {
    const pieces: AutoMovieIngestMidi.IKeyedScore = AutoMovieIngestMidi.read(
      file(2, 96, [...one(60), ...END], [...one(62), ...END]),
    );
    assert.deepEqual(pieces.notes.map(({ pitch }) => pitch), [60]);
    assert.deepEqual(pieces.findings!.map(({ path }): string => path), ["MThd"]);
    // 25 frames of 40 ticks make 1,000 ticks a second.
    const coded: AutoMovieIngestMidi.IKeyedScore = AutoMovieIngestMidi.read(file(0, 0xe728, [...one(60), ...END]));
    assert.equal(coded.division, 1000);
    assert.deepEqual(coded.notes[0]!.seconds, { start: 0, end: 0.096 });
    assert.deepEqual(coded.findings!.map(({ path }): string => path), ["clock"]);
    // A code of 32 frames does not exist and counts as that many a second.
    const [strange]: AutoMovieIngestMidi.IScore[] = AutoMovieIngestMidi.decode(file(0, 0xe028, [...one(60), ...END]));
    assert.deepEqual(strange!.clock, { type: "second", numerator: 1280, denominator: 1 });
    assert.deepEqual(strange!.findings!.map(({ path }): string => path), ["MThd"]);
  });

  test("beats a meter simply where compound beats cannot fill it", (): void => {
    const [score]: AutoMovieIngestMidi.IScore[] = AutoMovieIngestMidi.decode(
      file(0, 96, [0x00, ...tempo(500_000), 0x00, 0xff, 0x58, 0x04, 1, 2, 24, 8, ...one(60), ...END]),
      { grouping: (): "compound" => "compound" },
    );
    assert.deepEqual(score!.beats.map(({ tick }) => tick), [0]);
    assert.deepEqual(score!.findings!.map(({ path }): string => path), ["grouping"]);
  });

  test("caps generated bars on extreme delta times for both quarter and time-code clocks", (): void => {
    // Quarter clock: 1 tick/quarter, 4/4 bar = 4 ticks; 500_000 ticks asks for 125_000 bars.
    const quarter: IAutoMovieDecodedScore = AutoMovieIngestMidi.read(
      file(0, 1, [
        0x00, ...tempo(500_000),
        0x00, 0xff, 0x58, 0x04, 4, 2, 24, 8,
        0x00, 0x90, 60, 64,
        ...delta(500_000), 0x80, 60, 0,
        ...END,
      ]),
    );
    assert.ok(
      quarter.unsupported.some(
        ({ kind, reason }): boolean =>
          kind === "meter" && reason.includes("100000"),
      ),
      JSON.stringify(quarter.unsupported),
    );
    assert.ok(quarter.beats.length > 0 && quarter.beats.length <= 400_000);

    // Time-code clock: 25 fps * 40 ticks = 1000 ticks/s; 2/4 at 0.1 s/quarter = 200 ticks/bar.
    const [timed]: AutoMovieIngestMidi.IScore[] = AutoMovieIngestMidi.decode(
      file(0, 0xe728, [
        0x00, ...tempo(100_000),
        0x00, 0xff, 0x58, 0x04, 2, 2, 24, 8,
        0x00, 0x90, 60, 64,
        ...delta(21_000_000), 0x80, 60, 0,
        ...END,
      ]),
    );
    assert.equal(timed!.bars.length, 100_000);
    assert.ok(
      timed!.unsupported.some(
        ({ kind, reason }): boolean =>
          kind === "meter" && reason.includes("100000"),
      ),
      JSON.stringify(timed!.unsupported),
    );
  });

  test("refuses a file without a header or a tick", (): void => {
    const cases: readonly [Uint8Array, RegExp][] = [
      [file(0, 0, END), /at least one tick/],
      [file(0, 0xe700, END), /at least one tick/],
      [Uint8Array.from([0x4d, 0x54, 0x72, 0x6b]), /Expected a MThd/],
      [file(0, 96, END).subarray(14), /Expected a MThd/],
      [file(0, 96, END).subarray(0, 12), /at least 6 bytes/],
    ];
    for (const [bytes, reason] of cases) assert.throws(() => AutoMovieIngestMidi.read(bytes), reason);
  });
});
