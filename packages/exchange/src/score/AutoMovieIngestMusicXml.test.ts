import assert from "node:assert/strict";
import { AutoMovieFilmSound } from "@automovie/film";
import type {
  IAutoMovieDecodedScore,
  IAutoMovieScore,
} from "@automovie/interface";
import { describe, test } from "vitest";

import type { IScoreDraft } from "../internal/score/IScoreDraft";
import { listScoreVoices } from "../internal/score/listScoreVoices";
import { AutoMovieIngestMidi } from "./AutoMovieIngestMidi";
import { AutoMovieIngestMusicXml } from "./AutoMovieIngestMusicXml";

describe("AutoMovieIngestMusicXml", () => {
  test("a dotted-quarter tempo at the same number shortens every later quarter, as a MIDI file of the same music does", () => {
    const score: IAutoMovieDecodedScore = AutoMovieIngestMusicXml.read(CHANGE);
    assert.equal(score.format, "musicxml");
    assert.equal(score.division, 2);
    assert.deepEqual(score.tempos, [
      { tick: 0, secondsPerQuarter: 0.5, second: 0 },
      { tick: 6, secondsPerQuarter: 1 / 3, second: 1.5 },
    ]);
    assert.deepEqual(score.meters, [{ tick: 0, numerator: 4, denominator: 4 }]);
    assert.deepEqual(
      score.notes.map(({ pitch, onset, duration, fingering, staff, voice, seconds }) => [pitch, onset, duration, fingering, staff, voice, seconds]),
      [
        [60, 0, 2, 1, null, null, { start: 0, end: 0.5 }],
        [64, 0, 2, 3, null, null, { start: 0, end: 0.5 }],
        [62, 2, 4, 2, null, null, { start: 0.5, end: 1.5 }],
        [67, 6, 2, 5, null, null, { start: 1.5, end: 1.5 + 1 / 3 }],
      ],
    );
    assert.deepEqual(score.unsupported, []);
    // Three quarters of 4/4 open the score, so it is a pickup on beats 2 to 4.
    assert.deepEqual(score.beats, [
      { tick: 0, second: 0, bar: 0, beat: 2 },
      { tick: 2, second: 0.5, bar: 0, beat: 3 },
      { tick: 4, second: 1, bar: 0, beat: 4 },
      { tick: 6, second: 1.5, bar: 1, beat: 1 },
    ]);

    // The same music as a MIDI file: 500000 and 333333 microseconds per
    // quarter note, two ticks per quarter.
    const midi: IAutoMovieDecodedScore = AutoMovieIngestMidi.read(SAME_MIDI);
    assert.deepEqual(midi.notes.map(({ pitch, onset }) => [pitch, onset]), score.notes.map(({ pitch, onset }) => [pitch, onset]));
    // Microseconds round 1/3 s; the onsets agree within one sample at 48 kHz.
    midi.notes.forEach((note, i): void => {
      assert.ok(Math.abs(note.seconds!.start - score.notes[i]!.seconds!.start) < 1 / 48_000);
      assert.ok(Math.abs(note.seconds!.end - score.notes[i]!.seconds!.end) < 1 / 48_000);
    });
  });

  test("backup and forward place two staves of one part, a divisions change joins one grid, and a tie sounds as one note", () => {
    const score: IAutoMovieDecodedScore = AutoMovieIngestMusicXml.read(PIANO);
    // Divisions 2 and then 3 meet on a grid of 6 ticks per quarter, which the grace note
    // divides into 960.
    const fine: number = 160;
    assert.equal(score.division, 6 * fine);
    assert.deepEqual(score.meters, [{ tick: 0, numerator: 6, denominator: 8 }]);
    // 3+3/8 beats once per group of three eighths; the short last bar keeps
    // only its downbeat.
    assert.deepEqual(score.beats.map(({ tick, bar, beat }) => [tick / fine, bar, beat]), [[0, 0, 1], [9, 0, 2], [18, 1, 1]]);
    // Without a caller graceTiming policy, Exchange never guesses unstated grace timing:
    // the unstated grace note is omitted with a diagnostic and the following note keeps its full written duration 2.
    assert.deepEqual(
      score.notes.map(({ pitch, onset, duration, staff, voice, fingering }) => [pitch, onset / fine, duration / fine, staff, voice, fingering]),
      [
        // Right hand: a dotted half C5 tied over the bar to a quarter.
        [72, 0, 24, 1, "1", 5],
        // Left hand after <backup>: a quarter rest, then a C3 eighth;
        // <forward> skips an eighth before G2.
        [48, 6, 3, 2, "5", 1],
        [43, 12, 6, 2, "5", null],
        // Second measure, after a divisions change to 3: full written duration preserved.
        [74, 24, 2, 1, "1", 4],
      ],
    );
    // The measure's own <sound tempo> is quarter notes per minute.
    assert.deepEqual(score.tempos, [{ tick: 0, secondsPerQuarter: 60 / 90, second: 0 }]);
    assert.deepEqual(
      score.unsupported.map(({ kind, track, tick }) => [kind, track, tick / fine]),
      [
        ["graceNote", 0, 24],
        ["repeat", 0, 26],
      ],
    );
  });

  test("a direction's metronome mark wins over its sound tempo, a pickup starts the score, and an empty measure lasts its bar", () => {
    const score: IAutoMovieDecodedScore = AutoMovieIngestMusicXml.read(PICKUP);
    // The half note beat at 30 is 1 s per quarter; the sound's 200 is ignored.
    assert.deepEqual(score.tempos, [{ tick: 0, secondsPerQuarter: 1, second: 0 }]);
    assert.deepEqual(score.meters, [{ tick: 0, numerator: 3, denominator: 4 }]);
    // Pickup of one quarter, an empty 3/4 bar, then the downbeat.
    assert.deepEqual(score.notes.map(({ pitch, onset, seconds }) => [pitch, onset, seconds]), [
      [67, 0, { start: 0, end: 1 }],
      [72, 4, { start: 4, end: 7 }],
    ]);
    // The fermata adds no time; it is reported for the author to time.
    assert.deepEqual(score.unsupported.map(({ kind, tick }) => [kind, tick]), [["fermata", 4]]);
    // The pickup is the third beat of 3/4, and the empty bar beats in full.
    assert.deepEqual(score.beats.map(({ tick, second, bar, beat }) => [tick, second, bar, beat]), [
      [0, 0, 0, 3],
      [1, 1, 1, 1], [2, 2, 1, 2], [3, 3, 1, 3],
      [4, 4, 2, 1], [5, 5, 2, 2], [6, 6, 2, 3],
    ]);
  });

  test("a score without a tempo reads its notes without seconds and reports why", () => {
    const score: IAutoMovieDecodedScore = AutoMovieIngestMusicXml.read(
      document(`<measure number="1"><attributes><divisions>1</divisions></attributes>${note("C", 4, 1, "<technical><fingering>1</fingering></technical>")}</measure>`),
    );
    assert.equal(score.notes[0]!.seconds, null);
    assert.deepEqual(score.unsupported.map(({ kind }) => kind), ["missingTempo"]);
  });

  test("reads both roots of one piece as equal scores", () => {
    const measure = (content: string): string => `<measure number="1">${content}</measure>`;
    const first: string = `<attributes><divisions>1</divisions></attributes>${note("C", 4, 1, "")}`;
    const second: string = `<attributes><divisions>1</divisions></attributes>${note("G", 3, 1, "")}`;
    const list: string = `<part-list><score-part id="A"><part-name>A</part-name></score-part><score-part id="B"><part-name>B</part-name></score-part></part-list>`;
    const partwise: IAutoMovieScore = AutoMovieIngestMusicXml.decode(
      `<score-partwise>${list}<part id="A">${measure(first)}</part><part id="B">${measure(second)}</part></score-partwise>`,
    );
    const timewise: IAutoMovieScore = AutoMovieIngestMusicXml.decode(
      `<score-timewise>${list}${measure(`<part id="A">${first}</part><part id="B">${second}</part>`)}</score-timewise>`,
    );
    assert.equal(partwise.notes.length, 2);
    assert.deepEqual(timewise, partwise);
  });

  test("starts each measure of all parts together, however far one of them is filled", () => {
    const [flute, bass]: readonly [readonly string[], readonly string[]] = [
      // One quarter of four, and a tie from the third measure into the fourth.
      [
        `<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>${note("C", 5, 1, "")}`,
        note("D", 5, 4, ""),
        note("E", 5, 4, "", `<tie type="start"/>`),
        note("E", 5, 4, "", `<tie type="stop"/>`),
      ],
      // The second measure ends in a gap that a <forward> fills, and a fifth one stands here alone.
      [
        `<attributes><divisions>1</divisions></attributes>${note("C", 3, 4, "")}`,
        `${note("D", 3, 1, "")}<forward><duration>4</duration></forward>`,
        note("E", 3, 4, ""),
        note("F", 3, 4, ""),
        note("G", 3, 2, ""),
      ],
    ];
    const part = (id: string, contents: readonly string[]): string =>
      `<part id="${id}">${contents.map((content, at) => `<measure number="${at + 1}">${content}</measure>`).join("")}</part>`;
    for (const order of [["A", "B"], ["B", "A"]]) {
      const score: IAutoMovieScore = AutoMovieIngestMusicXml.decode(
        `<score-partwise><part-list><score-part id="A"/><score-part id="B"/></part-list>${order.map((id) => part(id, id === "A" ? flute : bass)).join("")}</score-partwise>`,
      );
      const notes = (id: string): number[][] => score.notes
        .filter(({ track }) => order[track] === id)
        .map(({ pitch, onset, duration }) => [pitch!, onset, duration]);
      assert.deepEqual(notes("A"), [[72, 0, 1], [74, 4, 4], [76, 9, 8]]);
      assert.deepEqual(notes("B"), [[48, 0, 4], [50, 4, 1], [52, 9, 4], [53, 13, 4], [55, 17, 2]]);
      assert.deepEqual(score.bars.map(({ tick, name }) => [tick, name]), [[0, "1"], [4, "2"], [9, "3"], [13, "4"], [17, "5"]]);
    }
  });

  test("reads the text of a character data section", () => {
    const score: AutoMovieIngestMusicXml.IScore = AutoMovieIngestMusicXml.decode(document(
      `<measure number="1"><attributes><divisions><![CDATA[2]]></divisions></attributes>${note("C", 4, 2, "").replace("C", "<![CDATA[D]]>")}</measure>`,
    ));
    assert.deepEqual(score.notes.map(({ pitch, duration }) => [pitch, duration]), [[62, 2]]);
    assert.equal(score.findings, undefined);
  });

  test("keeps the marks of any instrument, quarter tones, cues, grace notes and named drums", () => {
    const score: IAutoMovieScore = AutoMovieIngestMusicXml.decode(`<score-partwise>
<part-list><score-part id="P1"><part-name>Band</part-name>
<score-instrument id="D1"><instrument-name>Snare Drum</instrument-name></score-instrument>
<midi-instrument id="D1"><midi-unpitched>39</midi-unpitched></midi-instrument></score-part></part-list>
<part id="P1"><measure number="1"><attributes><divisions>1</divisions></attributes>
${note("A", 4, 1, "<technical><open-string/></technical>")}
${note("B", 4, 1, "<technical><string>2</string><fingering>3</fingering></technical>")}
<note><pitch><step>A</step><alter>0.5</alter><octave>4</octave></pitch><duration>1</duration></note>
<note><grace slash="yes"/><pitch><step>C</step><octave>5</octave></pitch></note>
<note><cue/><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration></note>
<note><unpitched><display-step>C</display-step><display-octave>5</display-octave></unpitched><duration>1</duration><instrument id="D1"/></note>
</measure></part></score-partwise>`);
    assert.deepEqual(
      score.notes.map(({ onset, pitch, grace, cue }) => [onset, pitch, grace, cue]),
      [
        [0, 69, null, false],
        [1, 71, null, false],
        [2, 69.5, null, false],
        [3, 72, { slash: "yes" }, false],
        [3, 72, null, true],
        [4, null, null, false],
      ],
    );
    assert.deepEqual(
      score.notes.slice(0, 2).map(({ marks }) => marks[0]!.children.map(({ type, text }) => [type, text])),
      [[["open-string", ""]], [["string", "2"], ["fingering", "3"]]],
    );
    const drum: IAutoMovieScore.INote = score.notes[5]!;
    assert.deepEqual(drum.instrument, { id: "D1", name: "Snare Drum", key: 38 });
    assert.deepEqual(drum.display, { step: "C", octave: 5 });
    assert.deepEqual(score.unsupported.map(({ kind }) => kind), ["missingTempo"]);
  });

  /** Key, onset and length in quarter notes of a synthetic single-measure timing fixture. */
  function played(
    content: string,
    tempo: string = `<sound tempo="60"/>`,
    options: AutoMovieIngestMusicXml.IReadOptions = {},
  ): { notes: (readonly number[])[]; told: string[] } {
    const score: IAutoMovieDecodedScore = AutoMovieIngestMusicXml.read(
      document(`<measure number="1"><attributes><divisions>4</divisions></attributes>${tempo}${content}</measure>`),
      options,
    );
    return {
      notes: score.notes.map(({ pitch, onset, duration }) => [pitch, onset / score.division, duration / score.division]),
      told: score.unsupported.map(({ kind }) => kind),
    };
  }

  test("applies explicit grace attributes literally, refuses to guess unstated timing, and delegates unstated timing to caller policy", () => {
    const grace = (attributes: string, step: string, more: string = ""): string =>
      `<note><grace${attributes}/>${more}<pitch><step>${step}</step><octave>5</octave></pitch></note>`;
    const [before, after] = [note("C", 4, 4, ""), note("G", 4, 4, "")];

    // 1. Explicit format-stated attributes work with zero caller policy and no diagnostic (except make-time shift note).
    assert.deepEqual(played(before + grace(` steal-time-previous="25"`, "A") + after),
      { notes: [[60, 0, 0.75], [81, 0.75, 0.25], [67, 1, 1]], told: [] });
    assert.deepEqual(played(before + grace(` steal-time-following="25"`, "A") + after),
      { notes: [[60, 0, 1], [81, 1, 0.25], [67, 1.25, 0.75]], told: [] });
    assert.deepEqual(played(before + grace(` make-time="2"`, "A") + after),
      { notes: [[60, 0, 1], [81, 1, 0.5], [67, 1.5, 0.5]], told: ["graceNote"] });

    // 2. Unstated grace timing is NEVER guessed by Exchange by default: surrounding notes stay intact,
    //    literal decode keeps the grace element, and read reports an ordered graceNote diagnostic.
    assert.deepEqual(played(grace("", "A") + after), { notes: [[67, 0, 1]], told: ["graceNote"] });
    assert.deepEqual(played(grace("", "A") + note("G", 4, 6, "")), { notes: [[67, 0, 1.5]], told: ["graceNote"] });
    const slashedPair: string = grace(` slash="yes"`, "A") + grace(` slash="yes"`, "C", "<chord/>");
    assert.deepEqual(played(before + slashedPair + after), { notes: [[60, 0, 1], [67, 1, 1]], told: ["graceNote"] });

    // Partial result: one explicit grace step beside one unstated step preserves the explicit step and reports the omitted one.
    assert.deepEqual(
      played(before + grace(` steal-time-previous="25"`, "B") + grace("", "A") + after),
      { notes: [[60, 0, 0.75], [83, 0.75, 0.25], [67, 1, 1]], told: ["graceNote"] },
    );

    // Literal decode preserves every unstated grace attribute without synthesizing durations.
    const literal: IAutoMovieScore = AutoMovieIngestMusicXml.decode(
      document(`<measure number="1"><attributes><divisions>4</divisions></attributes>${before}${slashedPair}${after}</measure>`),
    );
    assert.deepEqual(
      literal.notes.map(({ pitch, onset, duration, grace: g }) => [pitch, onset, duration, g]),
      [
        [60, 0, 4, null],
        [81, 4, 0, { slash: "yes" }],
        [72, 4, 0, { slash: "yes" }],
        [67, 4, 4, null],
      ],
    );

    // 3. Synthetic nonmusical caller timing policy: caller receives literal facts (including null tempo when absent)
    //    and decides placement/duration cleanly for both "on" and "before" placements and chords.
    const seenContexts: AutoMovieIngestMusicXml.IGraceTimingContext[] = [];
    const syntheticPolicy: AutoMovieIngestMusicXml.IGraceTimingPolicy = (ctx) => {
      seenContexts.push(ctx);
      if (ctx.slashed) {
        const dt: number = ctx.secondsPerQuarter === null ? ctx.ticks / 4 : (0.1 / ctx.secondsPerQuarter) * ctx.ticks;
        return {
          placement: ctx.freeBefore > 0 ? "before" : "on",
          duration: dt,
          reason: "synthetic caller fixed-interval policy",
        };
      }
      return {
        placement: "on",
        duration: ctx.followingDuration * 0.25,
        reason: "synthetic caller quarter-share policy",
      };
    };
    assert.deepEqual(
      played(grace("", "A") + after, `<sound tempo="60"/>`, { graceTiming: syntheticPolicy }),
      { notes: [[81, 0, 0.25], [67, 0.25, 0.75]], told: ["graceNote"] },
    );
    // At 60 qpm (1 s/quarter), 0.1 s = 0.1 quarter = 96/960 ticks before beat.
    assert.deepEqual(
      played(before + slashedPair + after, `<sound tempo="60"/>`, { graceTiming: syntheticPolicy }),
      {
        notes: [[60, 0, 0.9], [72, 0.9, 0.1], [81, 0.9, 0.1], [67, 1, 1]],
        told: ["graceNote"],
      },
    );
    // Without a tempo, Exchange passes secondsPerQuarter: null (never fabricates 0.5 s/quarter).
    seenContexts.length = 0;
    const noTempo = played(slashedPair + after, "", { graceTiming: syntheticPolicy });
    assert.equal(seenContexts.length, 1);
    assert.equal(seenContexts[0]!.secondsPerQuarter, null);
    assert.deepEqual(noTempo.notes, [[72, 0, 0.25], [81, 0, 0.25], [67, 0.25, 0.75]]);
    assert.deepEqual(noTempo.told, ["graceNote", "missingTempo"]);

    // Returning null from caller policy omits the unstated grace note cleanly and keeps host notes intact.
    assert.deepEqual(
      played(before + grace("", "A") + after, `<sound tempo="60"/>`, { graceTiming: (): null => null }),
      { notes: [[60, 0, 1], [67, 1, 1]], told: ["graceNote"] },
    );

    // Explicit unavailable steal-time-previous at onset 0 refuses without calling graceTiming,
    // and a mixed run preserves all step diagnostics in source order.
    let calledOnExplicitRefusal: number = 0;
    const mixedDoc: AutoMovieIngestMusicXml.IKeyedScore = AutoMovieIngestMusicXml.read(
      document(
        `<measure number="1"><attributes><divisions>4</divisions></attributes><sound tempo="60"/>` +
          grace(` make-time="1"`, "B") +
          grace(` steal-time-previous="25"`, "A") +
          grace("", "C") +
          after +
          `</measure>`,
      ),
      {
        graceTiming: (ctx) => {
          ++calledOnExplicitRefusal;
          return {
            placement: "on",
            duration: ctx.followingDuration * 0.25,
            reason: "synthetic absent-intent step",
          };
        },
      },
    );
    assert.equal(calledOnExplicitRefusal, 1);
    assert.equal(mixedDoc.unsupported.length, 3);
    assert.match(mixedDoc.unsupported[0]!.reason, /takes that time from the note after it/u);
    assert.match(mixedDoc.unsupported[1]!.reason, /steal-time-previous.*none ends at this onset/u);
    assert.equal(mixedDoc.unsupported[2]!.reason, "synthetic absent-intent step");

    // Public path: same-tick interleaved A, B, A across voice 1 and voice 2 preserves exact A, B, A
    // diagnostic order (not A, A, B), and terminal own=0 overflow at ticks<960 refuses overflowing
    // steps while preserving representable steps and contrasting with bounded own>0 shrinking.
    const interleavedVoices: AutoMovieIngestMusicXml.IKeyedScore = AutoMovieIngestMusicXml.read(
      document(
        `<measure number="1"><attributes><divisions>4</divisions></attributes><sound tempo="60"/>` +
          `<note><grace make-time="1"/><pitch><step>C</step><octave>5</octave></pitch><voice>1</voice></note>` +
          `<note><grace steal-time-previous="25"/><pitch><step>D</step><octave>5</octave></pitch><voice>2</voice></note>` +
          `<note><grace/><pitch><step>E</step><octave>5</octave></pitch><voice>1</voice></note>` +
          `<note><pitch><step>G</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice></note>` +
          `</measure>`,
      ),
    );
    assert.equal(interleavedVoices.unsupported.length, 3);
    assert.match(interleavedVoices.unsupported[0]!.reason, /takes that time from the note after it/u);
    assert.match(interleavedVoices.unsupported[1]!.reason, /steal-time-previous.*none ends at this onset/u);
    assert.match(interleavedVoices.unsupported[2]!.reason, /states no time for a grace note/u);

    // Terminal own=0 with ticks=4 (scale=240): MAX_VALUE make-time overflows scaled ticks and is
    // refused while an adjacent representable step survives; contrast with own=4 where MAX_VALUE shrinks cleanly.
    const terminalOverflow: AutoMovieIngestMusicXml.IKeyedScore = AutoMovieIngestMusicXml.read(
      document(
        `<measure number="1"><attributes><divisions>4</divisions></attributes><sound tempo="60"/>` +
          `<note><grace make-time="2"/><pitch><step>C</step><octave>5</octave></pitch></note>` +
          `<note><grace make-time="${Number.MAX_VALUE}"/><pitch><step>D</step><octave>5</octave></pitch></note>` +
          `</measure>`,
      ),
    );
    assert.equal(terminalOverflow.division, 960);
    assert.deepEqual(
      terminalOverflow.notes.map(({ pitch, onset, duration }) => [pitch, onset, duration]),
      [[72, 0, 480]],
    );
    assert.equal(terminalOverflow.unsupported.length, 2);
    assert.match(terminalOverflow.unsupported[0]!.reason, /takes that time from the note after it/u);
    assert.match(terminalOverflow.unsupported[1]!.reason, /exceeds representable tick range/u);

    const boundedControl: AutoMovieIngestMusicXml.IKeyedScore = AutoMovieIngestMusicXml.read(
      document(
        `<measure number="1"><attributes><divisions>4</divisions></attributes><sound tempo="60"/>` +
          `<note><grace make-time="${Number.MAX_VALUE}"/><pitch><step>D</step><octave>5</octave></pitch></note>` +
          `<note><pitch><step>G</step><octave>4</octave></pitch><duration>4</duration></note>` +
          `</measure>`,
      ),
    );
    assert.deepEqual(
      boundedControl.notes.map(({ pitch, onset, duration }) => [pitch, onset, duration]),
      [[74, 0, 960], [67, 960, 0]],
    );
    assert.equal(boundedControl.unsupported.length, 1);
    assert.match(boundedControl.unsupported[0]!.reason, /takes that time from the note after it/u);
  });

  test("plays out the ornaments that a mark states and keeps the note of one it does not know", () => {
    const ornament = (marks: string, duration: number = 4): ReturnType<typeof played> =>
      played(note("C", 5, duration, `<ornaments>${marks}</ornaments>`));
    // Four notes from the upper one, a whole step above, are what the format takes by itself.
    const trill: (readonly number[])[] = [[74, 0, 0.25], [72, 0.25, 0.25], [74, 0.5, 0.25], [72, 0.75, 0.25]];
    assert.deepEqual(ornament("<trill-mark/>"), { notes: trill, told: ["ornament"] });
    assert.deepEqual(ornament(`<trill-mark trill-step="whole"/><wavy-line type="start"/>`), { notes: trill, told: [] });
    assert.deepEqual(ornament(`<trill-mark trill-step="half" start-note="main" two-note-turn="half"/>`, 12).notes,
      [[72, 0, 0.75], [73, 0.75, 0.75], [72, 1.5, 0.75], [73, 2.25, 0.25], [71, 2.5, 0.25], [72, 2.75, 0.25]]);
    assert.deepEqual(ornament(`<mordent trill-step="half" second-beat="25" last-beat="50"/>`).notes,
      [[72, 0, 0.25], [71, 0.25, 0.25], [72, 0.5, 0.5]]);
    assert.deepEqual(ornament("<inverted-mordent/>").notes.map(([key]) => key), [72, 74, 72]);
    assert.deepEqual(ornament("<turn/>").notes.map(([key]) => key), [74, 72, 70, 72]);
    assert.deepEqual(ornament("<delayed-inverted-turn/>").notes,
      [[72, 0, 0.5], [70, 0.5, 0.125], [72, 0.625, 0.125], [74, 0.75, 0.125], [72, 0.875, 0.125]]);
    assert.deepEqual(ornament("<other-ornament>x</other-ornament>"), { notes: [[72, 0, 1]], told: ["ornament"] });
  });

  test("repeats the notes of a tremolo by its marks, and alternates two", () => {
    const tremolo = (marks: string, type: string): string => `<ornaments><tremolo type="${type}">${marks}</tremolo></ornaments>`;
    // One mark on a quarter note gives eighth notes.
    assert.deepEqual(played(note("C", 4, 4, tremolo("1", "single"))), { notes: [[60, 0, 0.5], [60, 0.5, 0.5]], told: [] });
    assert.deepEqual(played(note("C", 4, 4, tremolo("1", "start")) + note("E", 4, 4, tremolo("1", "stop"))),
      { notes: [[60, 0, 0.5], [64, 0.5, 0.5], [60, 1, 0.5], [64, 1.5, 0.5]], told: [] });
    const roll = played(note("C", 4, 4, tremolo("0", "unmeasured")));
    assert.deepEqual([roll.notes.length, roll.told], [8, ["ornament"]]);
  });

  test("sounds a transposing part where it is heard", () => {
    const score: IAutoMovieDecodedScore = AutoMovieIngestMusicXml.read(document(
      `<measure number="1"><attributes><divisions>1</divisions><transpose><diatonic>-1</diatonic><chromatic>-2</chromatic></transpose></attributes>${note("C", 5, 1, "")}</measure>`,
    ));
    assert.equal(score.notes[0]!.pitch, 70);
  });

  test("lists the bars as they are played, with the seconds of each playing", () => {
    const score: IAutoMovieScore = AutoMovieIngestMusicXml.decode(document(`
<measure number="1"><attributes><divisions>1</divisions></attributes><sound tempo="60"/>${note("C", 4, 1, "")}</measure>
<measure number="2"><barline location="left"><repeat direction="forward"/></barline>${note("D", 4, 1, "")}</measure>
<measure number="3"><barline location="left"><ending number="1" type="start"/></barline>${note("E", 4, 1, "")}<barline location="right"><ending number="1" type="stop"/><repeat direction="backward"/></barline></measure>
<measure number="4"><barline location="left"><ending number="2" type="start"/></barline>${note("F", 4, 2, "")}<barline location="right"><ending number="2" type="stop"/></barline></measure>
<measure number="5">${note("G", 4, 1, "")}<direction><direction-type><words>D.C. al Fine</words></direction-type><sound dacapo="yes"/></direction></measure>`));
    assert.deepEqual(
      score.played.map(({ bar, pass, second }) => [bar, pass, second]),
      [[0, 1, 0], [1, 1, 1], [2, 1, 2], [1, 2, 3], [3, 1, 4], [4, 1, 6], [0, 2, 7], [1, 3, 8], [3, 2, 9], [4, 2, 11]],
    );
    assert.deepEqual(score.bars.map(({ name }) => name), ["1", "2", "3", "4", "5"]);
  });

  test("moves a tempo by an offset that is meant for playback, and by no other", () => {
    const tempoAt = (attribute: string): number =>
      AutoMovieIngestMusicXml.decode(document(
        `<measure number="1"><attributes><divisions>2</divisions></attributes><direction><direction-type><words>x</words></direction-type><offset${attribute}>1</offset><sound tempo="90"/></direction>${note("C", 4, 2, "")}</measure>`,
      )).tempos[0]!.tick;
    assert.equal(tempoAt(` sound="yes"`), 1);
    assert.equal(tempoAt(""), 0);
  });

  test("keeps the note and reports an unrepresentable meter without expanding it", () => {
    const score: IAutoMovieScore = AutoMovieIngestMusicXml.decode(document(
      `<measure number="1"><attributes><divisions>1</divisions><time><beats>10000000000</beats><beat-type>4</beat-type></time></attributes><sound tempo="60"/>${note("C", 4, 1, "")}</measure>`,
    ));
    assert.deepEqual(score.notes.map(({ onset, duration, pitch }) => [onset, duration, pitch]), [[0, 1, 60]]);
    assert.deepEqual(score.unsupported.map(({ kind, tick }) => [kind, tick]), [["meter", 0]]);
    assert.match(score.unsupported[0]!.reason, /10000000000/u);
    assert.deepEqual(score.beats, []);
  });

  test("indexes a short pickup directly and reports an oversized full bar", () => {
    const meter = "<time><beats>400001</beats><beat-type>4</beat-type></time>";
    const score = AutoMovieIngestMusicXml.decode(document(
      `<measure number="1"><attributes><divisions>1</divisions>${meter}</attributes><sound tempo="60"/>${note("C", 4, 1, "")}</measure><measure number="2"/>`,
    ));
    assert.deepEqual(score.beats.map(({ bar, beat, tick }) => [bar, beat, tick]), [[0, 400001, 0]]);
    assert.deepEqual(score.unsupported.map(({ kind, tick }) => [kind, tick]), [["meter", 1]]);
    assert.match(score.unsupported[0]!.reason, /beat limit/u);
  });

  test("divides the quarter finely enough for the beats of its meter", () => {
    const score: IAutoMovieScore = AutoMovieIngestMusicXml.decode(document(
      `<measure number="1"><attributes><divisions>1</divisions><time><beats>6</beats><beat-type>8</beat-type></time></attributes>${note("C", 4, 3, "")}</measure>`,
    ));
    assert.deepEqual(score.clock, { type: "quarter", ticks: 2 });
    assert.deepEqual(score.beats.map(({ tick }) => tick), [0, 3]);
  });

  test("reads the music around a value that breaks the format and tells it", () => {
    const divisions = (value: string): string => `<attributes><divisions>${value}</divisions></attributes>`;
    const second: string = note("D", 4, 1, "");
    // Each case ends with a D of one quarter note at the expected tick.
    const cases: readonly (readonly [string, number, number])[] = [
      // A tempo of zero, a metronome mark of no known unit and one of no number.
      [`${divisions("1")}<sound tempo="0"/>`, 0, 1],
      [`${divisions("1")}<direction><direction-type><metronome><beat-unit>half note</beat-unit><per-minute>60</per-minute></metronome></direction-type></direction>`, 0, 1],
      [`${divisions("1")}<direction><direction-type><metronome><beat-unit>half</beat-unit><per-minute>ca. 60</per-minute></metronome></direction-type></direction>`, 0, 1],
      // No divisions, told once for both notes.
      [note("C", 4, 1, ""), 1, 1],
      // Divisions of zero, and then none for the notes.
      [`${divisions("0")}${note("C", 4, 1, "")}`, 1, 2],
      // Half a tick goes to a whole one, and a negative duration to none.
      [`${divisions("1")}${note("C", 4, 0.5, "")}`, 1, 1],
      [`${divisions("1")}${note("C", 4, -1, "")}`, 0, 1],
      // A note without an octave and one of no kind keep their time.
      [`${divisions("1")}<note><pitch><step>C</step></pitch><duration>2</duration></note>`, 2, 1],
      [`${divisions("1")}<note><duration>2</duration></note>`, 2, 1],
    ];
    for (const [content, onset, told] of cases) {
      const score: AutoMovieIngestMusicXml.IKeyedScore = AutoMovieIngestMusicXml.read(
        document(`<measure number="1">${content}${second}</measure>`),
      );
      const last: IAutoMovieDecodedScore.INote = score.notes[score.notes.length - 1]!;
      assert.deepEqual([last.pitch, last.onset, last.duration], [62, onset, 1]);
      assert.deepEqual(score.tempos, []);
      assert.deepEqual(score.findings!.map(({ path }) => path), new Array<string>(told).fill("part[0].measure[0]"));
    }
  });

  test("reads a part that the part list lacks after the listed ones", () => {
    const content = (step: string): string =>
      `<attributes><divisions>1</divisions></attributes>${note(step, 4, 1, "")}`;
    const score: AutoMovieIngestMusicXml.IScore = AutoMovieIngestMusicXml.decode(
      `<score-timewise><part-list><score-part id="A"/></part-list><measure number="1"><part id="B">${content("D")}</part><part id="A">${content("C")}</part></measure></score-timewise>`,
    );
    assert.deepEqual(score.notes.map(({ track, pitch }) => [track, pitch]), [[0, 60], [1, 62]]);
    assert.deepEqual(score.findings!.map(({ path }) => path), ["part[1]"]);
  });

  test("leaves a height past the MIDI keys to decode", () => {
    // C10 is key 132.
    const text: string = document(`<measure number="1"><attributes><divisions>1</divisions></attributes>${note("C", 10, 1, "")}${note("C", 4, 1, "")}</measure>`);
    assert.deepEqual(AutoMovieIngestMusicXml.decode(text).notes.map(({ pitch }) => pitch), [132, 60]);
    const keys: AutoMovieIngestMusicXml.IKeyedScore = AutoMovieIngestMusicXml.read(text);
    assert.deepEqual(keys.notes.map(({ pitch }) => pitch), [60]);
    assert.deepEqual(keys.findings!.map(({ path }) => path), ["part[0]"]);
  });

  test("caps extreme repeat counts, ignores prototype beat units, and refuses unsafe division LCMs", () => {
    const repeated: IAutoMovieScore = AutoMovieIngestMusicXml.decode(
      document(
        `<measure number="1"><attributes><divisions>1</divisions></attributes><sound tempo="60"/>${note("C", 4, 1, "")}<barline location="right"><repeat direction="backward" times="200000"/></barline></measure>`,
      ),
    );
    assert.equal(repeated.played.length, 100_000);
    assert.ok(
      repeated.unsupported.some(
        ({ kind, reason }): boolean =>
          kind === "repeat" && reason.includes("100000"),
      ),
      JSON.stringify(repeated.unsupported),
    );

    const protoUnit: AutoMovieIngestMusicXml.IKeyedScore = AutoMovieIngestMusicXml.read(
      document(
        `<measure number="1"><attributes><divisions>1</divisions></attributes><direction><direction-type><metronome><beat-unit>constructor</beat-unit><per-minute>120</per-minute></metronome></direction-type></direction>${note("C", 4, 1, "")}</measure>`,
      ),
    );
    assert.deepEqual(protoUnit.tempos, []);
    assert.deepEqual(
      protoUnit.findings!.map(({ path }): string => path),
      ["part[0].measure[0]"],
    );

    const overflowXml: string = document(
      `<measure number="1"><attributes><divisions>100003</divisions></attributes>${note("C", 4, 1, "")}</measure>
<measure number="2"><attributes><divisions>100019</divisions></attributes>${note("D", 4, 1, "")}</measure>
<measure number="3"><attributes><divisions>100043</divisions></attributes>${note("E", 4, 1, "")}</measure>
<measure number="4"><attributes><divisions>100049</divisions></attributes>${note("F", 4, 1, "")}</measure>`,
    );
    assert.throws(
      (): unknown => AutoMovieIngestMusicXml.decode(overflowXml),
      /safe integer range/u,
    );
  });

  test("refuses a root that is no score and malformed XML", () => {
    const cases: readonly (readonly [string, RegExp])[] = [
      [`<?xml version="1.0"?><opus></opus>`, /score-timewise/u],
      [`<score-partwise><part id="P1"></score-partwise>`, /unexpected close tag/iu],
    ];
    for (const [text, message] of cases) assert.throws(() => AutoMovieIngestMusicXml.read(text), message);
  });

  test("groups interleaved tracks and voices in one pass per note and preserves tied single-pass children", () => {
    for (const count of [8, 16]) {
      const partList: string = Array.from(
        { length: 2 },
        (_: unknown, p: number): string => `<score-part id="P${p}"><part-name>Part ${p}</part-name></score-part>`,
      ).join("");
      const parts: string = Array.from({ length: 2 }, (_: unknown, p: number): string => {
        const notesXml: string = Array.from({ length: count }, (_: unknown, i: number): string => {
          const voice: string = i % 2 === 0 ? "1" : "2";
          const step: string = ["C", "D", "E", "F", "G", "A", "B"][i % 7]!;
          const tie: string = i === 0 ? `<tie type="start"/>` : i === 1 ? `<tie type="stop"/>` : "";
          const pitchStep: string = i === 1 ? "C" : step;
          return `<note><pitch><step>${pitchStep}</step><octave>${4 + p}</octave></pitch><duration>1</duration>${tie}<voice>${voice}</voice><staff>${p + 1}</staff><notations><technical><fingering>${(i % 5) + 1}</fingering></technical></notations></note>`;
        }).join("");
        return `<part id="P${p}"><measure number="1"><attributes><divisions>1</divisions></attributes><sound tempo="120"/>${notesXml}</measure></part>`;
      }).join("");
      const xml: string = `<score-partwise><part-list>${partList}</part-list>${parts}</score-partwise>`;

      const score: IAutoMovieScore = AutoMovieIngestMusicXml.decode(xml);
      // Notes 0 and 1 in each part tie into one duration-2 note, leaving (count - 1) notes per part.
      assert.equal(score.notes.length, (count - 1) * 2);
      assert.equal(score.notes[0]!.duration, 2);
      assert.equal(score.notes[0]!.voice, "1");
      assert.equal(score.notes[1]!.voice, "1");
      assert.equal(score.notes[0]!.staff, 1);
      assert.equal(score.notes[count - 1]!.staff, 2);
      assert.equal(score.notes[0]!.marks.length, 2);

      // Direct boundary check on listScoreVoices: each played note's track and voice are read once,
      // and cue notes are skipped without reading track or voice.
      let trackReads: number = 0;
      let voiceReads: number = 0;
      const drafts: IScoreDraft[] = [];
      for (let i: number = 0; i < count * 2; ++i) {
        const raw: IScoreDraft = {
          track: i % 2,
          channel: null,
          pitch: 60 + (i % 7),
          display: null,
          instrument: null,
          grace: null,
          cue: i % 5 === 0,
          marks: [],
          velocity: null,
          onset: i,
          duration: 1,
          seconds: null,
          voice: i % 3 === 0 ? null : String((i % 2) + 1),
          staff: null,
        };
        drafts.push(
          new Proxy(raw, {
            get(target: IScoreDraft, prop: string | symbol): unknown {
              if (prop === "track") ++trackReads;
              else if (prop === "voice") ++voiceReads;
              return Reflect.get(target, prop, target);
            },
          }),
        );
      }
      const playedCount: number = drafts.filter(({ cue }: IScoreDraft): boolean => !cue).length;
      const grouped: IScoreDraft[][] = listScoreVoices(drafts);
      // Bounded linearly by playedCount plus at most one extra read per first-seen track/voice bucket;
      // cues are skipped without reading track or voice.
      assert.ok(trackReads <= playedCount + 2, `trackReads=${trackReads} played=${playedCount}`);
      assert.ok(voiceReads <= playedCount + grouped.length, `voiceReads=${voiceReads} played=${playedCount}`);
      assert.equal(
        grouped.reduce((sum: number, group: IScoreDraft[]): number => sum + group.length, 0),
        playedCount,
      );
    }
  });

  test("integrates Film's public AutoMovieFilmSound.resolveScoreGraceTiming policy across binary, ternary, tempo-absent, slashed, explicit and mixed-run boundary cases (M2)", () => {
    const readBeats = (
      xml: string,
      options?: AutoMovieIngestMusicXml.IReadOptions,
    ): {
      readonly notes: readonly (readonly [number, number, number])[];
      readonly told: readonly string[];
    } => {
      const score: IAutoMovieDecodedScore = AutoMovieIngestMusicXml.read(
        xml,
        options,
      );
      return {
        notes: score.notes.map(
          ({ pitch, onset, duration }) =>
            [pitch, onset / score.division, duration / score.division] as const,
        ),
        told: score.unsupported.map(({ kind }) => kind),
      };
    };

    // 1) Binary quarter host (1 quarter = 4/4) with unslashed unstated grace note:
    //    default read omits grace with unsupported("graceNote") and leaves host untouched;
    //    with Film's public policy, grace takes 1/2 (0.5 beat) on onset and shifts host to onset=0.5, duration=0.5.
    const binaryXml = document(`
<measure number="1">
  <attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>
  <sound tempo="120"/>
  <note><grace/><pitch><step>C</step><octave>4</octave></pitch><voice>1</voice></note>
  ${note("D", 4, 4, "", "<voice>1</voice>")}
</measure>`);
    assert.deepEqual(readBeats(binaryXml), {
      notes: [[62, 0, 1]],
      told: ["graceNote"],
    });
    assert.deepEqual(
      readBeats(binaryXml, {
        graceTiming: AutoMovieFilmSound.resolveScoreGraceTiming,
      }),
      {
        notes: [
          [60, 0, 0.5],
          [62, 0.5, 0.5],
        ],
        told: [],
      },
    );

    // 2) Ternary dotted-quarter host (1.5 quarters = 6/4): Film policy takes exact 2/3 (1.0 beat) on onset.
    const ternaryXml = document(`
<measure number="1">
  <attributes><divisions>4</divisions><time><beats>3</beats><beat-type>4</beat-type></time></attributes>
  <sound tempo="120"/>
  <note><grace/><pitch><step>C</step><octave>4</octave></pitch><voice>1</voice></note>
  ${note("D", 4, 6, "", "<voice>1</voice>")}
</measure>`);
    assert.deepEqual(
      readBeats(ternaryXml, {
        graceTiming: AutoMovieFilmSound.resolveScoreGraceTiming,
      }),
      {
        notes: [
          [60, 0, 1],
          [62, 1, 0.5],
        ],
        told: [],
      },
    );

    // 3) Slashed grace note WITHOUT tempo: Film policy refuses (returns null) without inventing tempo,
    //    so Exchange omits the grace note, preserves surrounding host notes intact, and reports ordered diagnostics.
    const slashedNoTempoXml = document(`
<measure number="1">
  <attributes><divisions>100</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>
  ${note("C", 4, 100, "", "<voice>1</voice>")}
  <note><grace slash="yes"/><pitch><step>D</step><octave>4</octave></pitch><voice>1</voice></note>
  ${note("C", 4, 100, "", "<voice>1</voice>")}
</measure>`);
    assert.deepEqual(
      readBeats(slashedNoTempoXml, {
        graceTiming: AutoMovieFilmSound.resolveScoreGraceTiming,
      }),
      {
        notes: [
          [60, 0, 1],
          [60, 1, 1],
        ],
        told: ["graceNote", "missingTempo"],
      },
    );

    // 4) Slashed grace note WITH explicit tempo=120 (0.5 s/quarter -> 0.07/0.5 = 0.14 beat before onset):
    //    Film policy places before onset, trimming preceding note to 0.86 beat and keeping following note at 1 beat.
    const slashedWithTempoXml = document(`
<measure number="1">
  <attributes><divisions>100</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>
  <sound tempo="120"/>
  ${note("C", 4, 100, "", "<voice>1</voice>")}
  <note><grace slash="yes"/><pitch><step>D</step><octave>4</octave></pitch><voice>1</voice></note>
  ${note("C", 4, 100, "", "<voice>1</voice>")}
</measure>`);
    const slashedWithTempo = readBeats(slashedWithTempoXml, {
      graceTiming: AutoMovieFilmSound.resolveScoreGraceTiming,
    });
    assert.equal(slashedWithTempo.notes.length, 3);
    assert.equal(slashedWithTempo.notes[0]![0], 60);
    assert.equal(slashedWithTempo.notes[1]![0], 62);
    assert.equal(slashedWithTempo.notes[2]![0], 60);
    assert.ok(Math.abs(slashedWithTempo.notes[0]![2] - 0.86) < 0.002);
    assert.ok(Math.abs(slashedWithTempo.notes[1]![1] - 0.86) < 0.002);
    assert.ok(Math.abs(slashedWithTempo.notes[1]![2] - 0.14) < 0.002);
    assert.deepEqual(slashedWithTempo.notes[2], [60, 1, 1]);
    assert.deepEqual(slashedWithTempo.told, []);

    // 5) Explicit format attributes & explicit refusal precedence:
    //    - Explicit steal-time-following="25" takes literal 25% (0.25 beat), never Film's 50%.
    //    - Explicit steal-time-previous="50" at onset 0 (no prior note) refuses directly without invoking Film policy,
    //      while a later unstated grace in the same measure resolves through Film policy and preserves diagnostic order.
    let policyCalls: number = 0;
    const explicitAndMixedXml = document(`
<measure number="1">
  <attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>
  <sound tempo="120"/>
  <note><grace steal-time-previous="50"/><pitch><step>E</step><octave>4</octave></pitch><voice>1</voice></note>
  <note><grace steal-time-following="25"/><pitch><step>C</step><octave>4</octave></pitch><voice>1</voice></note>
  ${note("D", 4, 4, "", "<voice>1</voice>")}
  <note><grace/><pitch><step>C</step><octave>4</octave></pitch><voice>1</voice></note>
  ${note("D", 4, 4, "", "<voice>1</voice>")}
</measure>`);
    const explicitMixed = readBeats(explicitAndMixedXml, {
      graceTiming: (ctx) => {
        ++policyCalls;
        return AutoMovieFilmSound.resolveScoreGraceTiming(ctx);
      },
    });
    // Film policy invoked ONLY for the single unstated grace note (NOT for explicit steal-time-previous or steal-time-following).
    assert.equal(policyCalls, 1);
    assert.deepEqual(explicitMixed.notes, [
      [60, 0, 0.25],
      [62, 0.25, 0.75],
      [60, 1, 0.5],
      [62, 1.5, 0.5],
    ]);
    assert.deepEqual(explicitMixed.told, ["graceNote"]);
  });
});

/** A partwise document of one part around the given measures. */
function document(measures: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">
<score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
<part id="P1">${measures}</part></score-partwise>`;
}

/** A pitched note of a duration in divisions, with its notations. */
function note(step: string, octave: number, duration: number, notations: string, extra: string = ""): string {
  return `<note>${extra.includes("<chord/>") ? "<chord/>" : ""}<pitch><step>${step}</step><octave>${octave}</octave></pitch><duration>${duration}</duration>${extra.replace("<chord/>", "")}${notations === "" ? "" : `<notations>${notations}</notations>`}</note>`;
}

/** A finger. */
function finger(value: number): string {
  return `<technical><fingering>${value}</fingering></technical>`;
}

/** A quarter note equals 120, then a dotted quarter does. */
const CHANGE: string = document(`
<measure number="1">
  <attributes><divisions>2</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>
  <direction><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>120</per-minute></metronome></direction-type></direction>
  ${note("C", 4, 2, finger(1))}
  ${note("E", 4, 2, finger(3), "<chord/>")}
  ${note("D", 4, 4, finger(2))}
</measure>
<measure number="2">
  <direction><direction-type><metronome><beat-unit>quarter</beat-unit><beat-unit-dot/><per-minute>120</per-minute></metronome></direction-type></direction>
  ${note("G", 4, 2, finger(5))}
</measure>`);

/** `CHANGE` as a format 0 MIDI file. */
const SAME_MIDI: Uint8Array = new Uint8Array([
  0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, 0, 2,
  0x4d, 0x54, 0x72, 0x6b, 0, 0, 0, 50,
  0x00, 0xff, 0x51, 0x03, 0x07, 0xa1, 0x20,
  0x00, 0x90, 60, 0x40,
  0x00, 0x90, 64, 0x40,
  0x02, 0x80, 60, 0x00,
  0x00, 0x80, 64, 0x00,
  0x00, 0x90, 62, 0x40,
  0x04, 0x80, 62, 0x00,
  0x00, 0xff, 0x51, 0x03, 0x05, 0x16, 0x15,
  0x00, 0x90, 67, 0x40,
  0x02, 0x80, 67, 0x00,
  0x00, 0xff, 0x2f, 0x00,
]);

/** Two staves of one part with voices, a tie, a grace note and a repeat. */
const PIANO: string = document(`
<measure number="1">
  <attributes><divisions>2</divisions><staves>2</staves><time><beats>3+3</beats><beat-type>8</beat-type></time></attributes>
  <sound tempo="90"/>
  ${note("C", 5, 6, `<tied type="start"/>${finger(5)}`, `<tie type="start"/><voice>1</voice><staff>1</staff>`)}
  <backup><duration>6</duration></backup>
  <note><rest/><duration>2</duration><voice>5</voice><staff>2</staff></note>
  ${note("C", 3, 1, finger(1), "<voice>5</voice><staff>2</staff>")}
  <forward><duration>1</duration><voice>5</voice><staff>2</staff></forward>
  ${note("G", 2, 2, "", "<voice>5</voice><staff>2</staff>")}
</measure>
<measure number="2">
  <attributes><divisions>3</divisions></attributes>
  ${note("C", 5, 3, `<tied type="stop"/>`, `<tie type="stop"/><voice>1</voice><staff>1</staff>`)}
  <note><grace/><pitch><step>E</step><octave>5</octave></pitch><voice>1</voice><staff>1</staff></note>
  ${note("D", 5, 1, finger(4), "<voice>1</voice><staff>1</staff>")}
  <barline location="right"><repeat direction="backward"/></barline>
</measure>`);

/** A pickup quarter, an empty bar, then a dotted-half downbeat. */
const PICKUP: string = document(`
<measure number="0" implicit="yes">
  <attributes><divisions>1</divisions><time><beats>3</beats><beat-type>4</beat-type></time></attributes>
  <direction><direction-type><metronome><beat-unit>half</beat-unit><per-minute>30</per-minute></metronome></direction-type><sound tempo="200"/></direction>
  ${note("G", 4, 1, finger(2))}
</measure>
<measure number="1"></measure>
<measure number="2">
  ${note("C", 5, 3, `<fermata/>${finger(1)}`)}
</measure>`);
