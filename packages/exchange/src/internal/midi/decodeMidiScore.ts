import type { IAutoMovieDecodedScore } from "@automovie/interface";

import type { IScoreBar } from "../score/IScoreBar";
import type { IScoreTempoMap } from "../score/IScoreTempoMap";
import { placeScoreBeats } from "../score/placeScoreBeats";
import { prepareScoreTempoMap } from "../score/prepareScoreTempoMap";

/**
 * Read a Standard MIDI File of format 0 or 1 into a score on its tick grid.
 *
 * The parsing ports music21 (BSD-3-Clause; github.com/cuthbertLab/music21,
 * commit 40e95ae567fe8b8e35317447dc74d5cdbb2fb83d) `music21/midi/base.py`:
 * `MidiFile.readstr` reads the `MThd` header; `MidiTrack.read` and
 * `processDataToEvents` read each `MTrk` chunk as delta times and events;
 * `MidiEvent.read` reads channel voice messages, `0xF0`/`0xF7` system
 * exclusive events and `0xFF` meta events, with running status;
 * `getVariableLengthNumber` reads delta times and lengths. From
 * `music21/midi/translate.py`, `getTimeForEvents` accumulates delta ticks into
 * absolute ticks, and `getNotesFromEvents` pairs each note-on with the next
 * note-off of its pitch and channel by walking the events backwards, a
 * note-on of velocity 0 counting as a note-off (`MidiEvent.isNoteOff`).
 * Seconds follow the tempo map of `prepareScoreTempoMap`.
 *
 * Where music21 is lenient this reader refuses instead: running status
 * without an earlier status (music21 assumes `0x90`), an event it cannot read
 * (music21 skips it), and an SMPTE time division. After a system exclusive or
 * meta event, running status is cancelled, as the Standard MIDI File 1.0
 * specification requires. A tempo is read from its microseconds per quarter
 * note exactly, not through a rounded BPM. A note-on with no note-off is
 * reported in `unsupported`, not dropped silently.
 *
 * @throws {Error} On a missing or malformed chunk, an unsupported format or
 *   division, a truncated event, a variable-length number of more than four
 *   bytes, or a tempo of zero.
 */
export function decodeMidiScore(bytes: Uint8Array): IAutoMovieDecodedScore {
  let at: number = 0;
  const need = (count: number, what: string): void => {
    if (at + count > bytes.length)
      throw new Error(`The MIDI file ends inside ${what} at byte ${at}.`);
  };
  const number = (length: number, what: string): number => {
    need(length, what);
    let sum: number = 0;
    for (let i: number = 0; i < length; ++i) sum = sum * 256 + bytes[at++]!;
    return sum;
  };
  const chunk = (id: string): number => {
    need(8, `the ${id} chunk header`);
    const found: string = String.fromCharCode(...bytes.subarray(at, at + 4));
    if (found !== id)
      throw new Error(`Expected a ${id} chunk at byte ${at}, found "${found}".`);
    at += 4;
    const length: number = number(4, `the ${id} chunk length`);
    need(length, `the ${id} chunk`);
    return length;
  };

  if (chunk("MThd") !== 6) throw new Error("The MThd chunk must be 6 bytes long.");
  const format: number = number(2, "the format");
  if (format !== 0 && format !== 1)
    throw new Error(`Cannot read MIDI file format ${format}; formats 0 and 1 are read.`);
  const tracks: number = number(2, "the track count");
  const division: number = number(2, "the division");
  if (division & 0x8000)
    throw new Error("Cannot read an SMPTE time division; ticks per quarter note are read.");
  if (division === 0) throw new Error("The division must give at least one tick per quarter note.");

  const tempos: { tick: number; track: number; order: number; micros: number }[] = [];
  const meters: { tick: number; track: number; order: number; numerator: number; denominator: number }[] = [];
  const notes: Omit<IAutoMovieDecodedScore.INote, "seconds">[] = [];
  const unsupported: IAutoMovieDecodedScore.IUnsupported[] = [];
  let order: number = 0;
  for (let track: number = 0; track < tracks; ++track) {
    const length: number = chunk("MTrk");
    const end: number = at + length;
    const timed: ITimedEvent[] = [];
    let tick: number = 0;
    let status: number | null = null;
    while (at < end) {
      tick += variable(end, "a delta time");
      if (at >= end) throw new Error(`Track ${track} ends after a delta time at byte ${at}.`);
      let first: number = bytes[at]!;
      if (first < 0x80) {
        if (status === null)
          throw new Error(`Track ${track} uses running status at byte ${at} before any status byte.`);
        first = status;
      } else ++at;
      if (first === 0xff) {
        status = null;
        if (at >= end) throw new Error(`Track ${track} ends inside a meta event at byte ${at}.`);
        const type: number = bytes[at++]!;
        const length: number = variable(end, "a meta event length");
        if (at + length > end) throw new Error(`Track ${track} ends inside a meta event at byte ${at}.`);
        const data: Uint8Array = bytes.subarray(at, at + length);
        at += length;
        if (type === 0x51) {
          if (length !== 3) throw new Error(`Track ${track} has a tempo event of ${length} bytes at tick ${tick}; it must be 3.`);
          const micros: number = data[0]! * 65536 + data[1]! * 256 + data[2]!;
          if (micros === 0) throw new Error(`Track ${track} sets a tempo of zero at tick ${tick}.`);
          tempos.push({ tick, track, order: order++, micros });
        } else if (type === 0x58) {
          if (length !== 4) throw new Error(`Track ${track} has a time signature of ${length} bytes at tick ${tick}; it must be 4.`);
          meters.push({ tick, track, order: order++, numerator: data[0]!, denominator: 2 ** data[1]! });
        } else if (type === 0x2f) break;
        continue;
      }
      if (first === 0xf0 || first === 0xf7) {
        status = null;
        const length: number = variable(end, "a system exclusive length");
        if (at + length > end) throw new Error(`Track ${track} ends inside a system exclusive event at byte ${at}.`);
        at += length;
        continue;
      }
      if (first >= 0xf0)
        throw new Error(`Track ${track} has the system message 0x${first.toString(16)} at byte ${at - 1}, which a MIDI file does not carry.`);
      status = first;
      const kind: number = first & 0xf0;
      const size: number = kind === 0xc0 || kind === 0xd0 ? 1 : 2;
      if (at + size > end) throw new Error(`Track ${track} ends inside a channel message at byte ${at}.`);
      const data1: number = bytes[at]!;
      const data2: number = size === 2 ? bytes[at + 1]! : 0;
      if (data1 > 0x7f || data2 > 0x7f)
        throw new Error(`Track ${track} has a data byte above 0x7f at byte ${at}.`);
      at += size;
      if (kind === 0x90 && data2 !== 0)
        timed.push({ tick, on: true, channel: first & 0x0f, pitch: data1, velocity: data2 });
      else if (kind === 0x80 || kind === 0x90)
        timed.push({ tick, on: false, channel: first & 0x0f, pitch: data1, velocity: 0 });
    }
    at = end;

    // getNotesFromEvents: walk backwards, so each note-on finds the next
    // note-off of its pitch and channel.
    const awaiting: Map<number, number> = new Map();
    const paired: Omit<IAutoMovieDecodedScore.INote, "seconds">[] = [];
    for (let i: number = timed.length - 1; i >= 0; --i) {
      const event: ITimedEvent = timed[i]!;
      const key: number = event.channel * 128 + event.pitch;
      if (!event.on) awaiting.set(key, event.tick);
      else {
        const off: number | undefined = awaiting.get(key);
        if (off === undefined)
          unsupported.push({
            kind: "unterminatedNote",
            track,
            tick: event.tick,
            reason: `pitch ${event.pitch} on channel ${event.channel} has no note-off after it`,
          });
        else
          paired.push({
            track,
            channel: event.channel,
            pitch: event.pitch,
            velocity: event.velocity,
            onset: event.tick,
            duration: off - event.tick,
            voice: null,
            staff: null,
            fingering: null,
          });
      }
    }
    notes.push(...paired.reverse());
  }

  tempos.sort((a, b): number => a.tick - b.tick || a.order - b.order);
  meters.sort((a, b): number => a.tick - b.tick || a.order - b.order);
  // A later tempo at the same tick replaces an earlier one.
  const map: IScoreTempoMap = prepareScoreTempoMap(
    division,
    tempos.map(({ tick, micros }) => ({ tick, secondsPerQuarter: micros / 1_000_000 })),
  );
  if (map.missing !== null) unsupported.push(map.missing);
  const seconds: IScoreTempoMap["seconds"] = map.seconds;

  // Bars run from each meter to the next, the last to the last release.
  const last: number = notes.reduce((end: number, note): number => Math.max(end, note.onset + note.duration), 0);
  const bars: IScoreBar[] = [];
  meters.forEach(({ tick, numerator, denominator }, i: number): void => {
    const until: number = meters[i + 1]?.tick ?? last;
    const length: number = (numerator * 4 * division) / denominator;
    if (!Number.isInteger(length)) {
      unsupported.push({ kind: "meter", track: null, tick, reason: `a bar of ${numerator}/${denominator} is not a whole number of ${division} ticks per quarter note` });
      return;
    }
    for (let at: number = tick; at < until; at += length)
      bars.push({ tick: at, length: Math.min(length, until - at), numerator, denominator, groups: null, padding: 0 });
  });
  const beats: IAutoMovieDecodedScore.IBeat[] = placeScoreBeats(division, bars, seconds, (bar: IScoreBar, reason: string): void => {
    unsupported.push({ kind: "meter", track: null, tick: bar.tick, reason });
  });

  return {
    format: "midi",
    division,
    tempos: map.tempos,
    meters: meters.map(({ tick, numerator, denominator }): IAutoMovieDecodedScore.IMeter => ({ tick, numerator, denominator })),
    beats,
    notes: notes
      .sort(
        (a, b): number =>
          a.onset - b.onset || a.track - b.track || a.channel! - b.channel! || a.pitch - b.pitch,
      )
      .map((note): IAutoMovieDecodedScore.INote => {
        const start: number | null = seconds(note.onset);
        return {
          ...note,
          seconds: start === null ? null : { start, end: seconds(note.onset + note.duration)! },
        };
      }),
    unsupported,
  };

  /** `getVariableLengthNumber`, bounded at the four bytes the specification allows. */
  function variable(end: number, what: string): number {
    let sum: number = 0;
    for (let i: number = 0; i < 4; ++i) {
      if (at >= end) throw new Error(`A MIDI track ends inside ${what} at byte ${at}.`);
      const byte: number = bytes[at++]!;
      sum = sum * 128 + (byte & 0x7f);
      if (!(byte & 0x80)) return sum;
    }
    throw new Error(`${what} at byte ${at - 4} runs past four bytes.`);
  }
}

/** One note-on or note-off at its absolute tick. */
interface ITimedEvent {
  tick: number;
  on: boolean;
  channel: number;
  pitch: number;
  velocity: number;
}
