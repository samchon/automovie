import type { IAutoMovieDecodedScore } from "@automovie/interface";
import { SaxesParser } from "saxes";

import type { IScoreBar } from "../score/IScoreBar";
import type { IScoreTempoMap } from "../score/IScoreTempoMap";
import { placeScoreBeats } from "../score/placeScoreBeats";
import { prepareScoreTempoMap } from "../score/prepareScoreTempoMap";

/**
 * Read an uncompressed partwise MusicXML document into a score on one tick
 * grid.
 *
 * The timing ports music21 (BSD-3-Clause; github.com/cuthbertLab/music21,
 * commit 40e95ae567fe8b8e35317447dc74d5cdbb2fb83d)
 * `music21/musicxml/xmlToM21.py`: `MeasureParser.parseAttributesTag` reads
 * `divisions`, kept by the part for later measures; `xmlToDuration` divides a
 * `duration` by them; `xmlBackup` moves the measure's offset back, never below
 * its start, and `xmlForward` moves it on without a note; `xmlToNote` keeps
 * the members of a `chord` at the first member's offset and advances once; a
 * `grace` note has no duration; `xmlToTempoIndication` reads a `metronome`'s
 * `beat-unit`, `beat-unit-dot`s and `per-minute`, and a direction's `sound
 * tempo` (quarter notes per minute) counts only when the direction has no
 * metronome, while a measure's own `sound tempo` always counts;
 * `xmlToTimeSignature` reads `beats` over `beat-type`; `handleFingering`
 * reads `technical/fingering`; `xmlMeasureToMeasure` and
 * `adjustTimeAttributesFromMeasure` start each measure where the last one's
 * notes and rests end, a measure with none lasting its time signature's bar;
 * `xmlBarline` keeps repeats and endings unexpanded; parts come in document
 * order (`xmlRootToScore`). Seconds per quarter note are `60 / per-minute /
 * beat`, the beat in quarter notes, as `MetronomeMark.secondsPerQuarter` of
 * `music21/tempo.py`. A note's key number is `12 * (octave + 1)` plus its step
 * and `alter` in semitones, middle C 60. The first part's measures are the
 * bars whose beats `placeScoreBeats` places, a short first one padded as a
 * pickup (`Measure.padAsAnacrusis`). A fermata is reported, not timed.
 *
 * Where music21 keeps each tied note apart, this reader sounds a note tied to
 * the last one of its pitch in its part as one note, as the MusicXML `tie`
 * element marks a tie for playback. Where music21 warns and skips a tempo of
 * zero, this reader refuses it. Positions are ticks of the least common
 * multiple of every `divisions`, so every duration lands on a whole tick.
 *
 * @throws {Error} On malformed XML, a root other than `score-partwise`, a
 *   `divisions` that is not a positive whole number, a duration before any
 *   `divisions` or off the tick grid, a pitch outside the MIDI keys, or a
 *   tempo that is not positive.
 */
export function decodeMusicXmlScore(text: string): IAutoMovieDecodedScore {
  const root: IElement = parse(text);
  if (root.name !== "score-partwise")
    throw new Error(`Cannot read a <${root.name}> document; a partwise MusicXML score (<score-partwise>) is read.`);
  const parts: readonly IElement[] = all(root, "part");

  // One grid for every part: the least common multiple of its divisions.
  let division: number = 1;
  for (const part of parts)
    for (const measure of all(part, "measure"))
      for (const attributes of all(measure, "attributes"))
        for (const element of all(attributes, "divisions"))
          division = lcm(division, divisionsOf(element));

  const tempos: { tick: number; order: number; secondsPerQuarter: number }[] = [];
  const meters: IAutoMovieDecodedScore.IMeter[] = [];
  const notes: IDraft[] = [];
  const unsupported: IAutoMovieDecodedScore.IUnsupported[] = [];
  const bars: IScoreBar[] = [];
  let order: number = 0;

  parts.forEach((part: IElement, track: number): void => {
    let scale: number | null = null;
    let bar: number | null = null;
    let meter: Pick<IScoreBar, "numerator" | "denominator" | "groups"> | null = null;
    let start: number = 0;
    const tied: Map<number, IDraft> = new Map();
    const report = (kind: IAutoMovieDecodedScore.IUnsupported["kind"], tick: number, reason: string): void => {
      unsupported.push({ kind, track, tick, reason });
    };
    const ticks = (element: IElement | undefined, what: string): number => {
      if (element === undefined) return 0;
      if (scale === null)
        throw new Error(`Part ${track} gives a ${what} duration before any <divisions>.`);
      const value: number = Number(element.text.trim()) * scale;
      if (!Number.isInteger(value) || value < 0)
        throw new Error(`Part ${track} has the ${what} duration "${element.text.trim()}", which is not a whole number of divisions.`);
      return value;
    };

    for (const [index, measure] of all(part, "measure").entries()) {
      let offset: number = 0;
      let highest: number = 0;
      let filled: boolean = false;
      let chordOnset: number = 0;
      const at = (): number => start + offset;
      for (const element of measure.children) {
        if (element.name === "attributes") {
          for (const divisions of all(element, "divisions"))
            scale = division / divisionsOf(divisions);
          for (const time of all(element, "time")) {
            const beats: readonly string[] = all(time, "beats").map(({ text }) => text.trim());
            const types: readonly string[] = all(time, "beat-type").map(({ text }) => text.trim());
            const numerator: number = beats.length === 1
              ? beats[0]!.split("+").reduce((sum: number, part: string): number => sum + Number(part), 0)
              : NaN;
            const denominator: number = types.length === 1 ? Number(types[0]) : NaN;
            if (!Number.isInteger(numerator) || numerator < 1 || !Number.isInteger(denominator) || denominator < 1) {
              report("meter", at(), `the time signature ${beats.join(",") || "(none)"} over ${types.join(",") || "(none)"} is not one fraction`);
              continue;
            }
            bar = (numerator * 4 * division) / denominator;
            const groups: number[] = beats[0]!.split("+").map(Number);
            meter = { numerator, denominator, groups: groups.length > 1 ? groups : null };
            if (!meters.some((meter) => meter.tick === at() && meter.numerator === numerator && meter.denominator === denominator))
              meters.push({ tick: at(), numerator, denominator });
          }
        } else if (element.name === "backup") {
          offset = Math.max(offset - ticks(first(element, "duration"), "backup"), 0);
        } else if (element.name === "forward") {
          offset += ticks(first(element, "duration"), "forward");
        } else if (element.name === "note") {
          const chord: boolean = first(element, "chord") !== undefined;
          const onset: number = chord ? chordOnset : offset;
          const grace: boolean = first(element, "grace") !== undefined;
          const duration: number = grace ? 0 : ticks(first(element, "duration"), "note");
          if (!chord) {
            chordOnset = offset;
            offset += duration;
          }
          highest = Math.max(highest, onset + duration);
          filled = true;
          const tick: number = start + onset;
          if (grace) {
            report("graceNote", tick, "a grace note has no duration of its own and is left out");
            continue;
          }
          if (first(element, "cue") !== undefined) {
            report("cueNote", tick, "a cue note is not sounded and is left out");
            continue;
          }
          if (first(element, "rest") !== undefined) continue;
          const pitched: IElement | undefined = first(element, "pitch");
          if (pitched === undefined) {
            report("unpitchedNote", tick, "an unpitched note has no key and is left out");
            continue;
          }
          const alter: number = Number(first(pitched, "alter")?.text.trim() ?? "0");
          if (!Number.isInteger(alter)) {
            report("microtone", tick, `an alteration of ${alter} semitones is not a key and is left out`);
            continue;
          }
          const step: number | undefined = STEPS[first(pitched, "step")?.text.trim() ?? ""];
          const octave: number = Number(first(pitched, "octave")?.text.trim());
          if (step === undefined || !Number.isInteger(octave))
            throw new Error(`Part ${track} has a note at tick ${tick} without a step from A to G and a whole octave.`);
          const pitch: number = 12 * (octave + 1) + step + alter;
          if (pitch < 0 || pitch > 127)
            throw new Error(`Part ${track} has a note at tick ${tick} of key ${pitch}, outside the MIDI keys 0 to 127.`);
          const notations: readonly IElement[] = all(element, "notations");
          if (notations.some((notation) => first(notation, "ornaments") !== undefined))
            report("ornament", tick, "an ornament is not played out; the written note is read");
          if (notations.some((notation) => first(notation, "fermata") !== undefined))
            report("fermata", tick, "a fermata adds no time; give its pause where the score is placed");
          const ties: readonly string[] = all(element, "tie").map(({ attributes }) => attributes.type ?? "");
          const held: IDraft | undefined = tied.get(pitch);
          if (ties.includes("stop") && held !== undefined && held.onset + held.duration === tick) {
            held.duration += duration;
            if (!ties.includes("start")) tied.delete(pitch);
            continue;
          }
          const fingers: readonly IElement[] = notations
            .flatMap((notation) => all(notation, "technical"))
            .flatMap((technical) => all(technical, "fingering"))
            .filter(({ attributes }) => attributes.alternate !== "yes");
          let fingering: number | null = null;
          if (fingers.length === 0)
            report("missingFingering", tick, `key ${pitch} has no fingering written`);
          else {
            const finger: number = Number(fingers[0]!.text.trim());
            if (fingers.length !== 1 || fingers[0]!.attributes.substitution === "yes" || !Number.isInteger(finger) || finger < 1 || finger > 5)
              report("fingering", tick, `key ${pitch} is fingered "${fingers.map(({ text }) => text.trim()).join(",")}", not one finger from 1 to 5`);
            else fingering = finger;
          }
          const staff: string | undefined = first(element, "staff")?.text.trim();
          const note: IDraft = {
            track,
            channel: null,
            pitch,
            velocity: null,
            onset: tick,
            duration,
            voice: first(element, "voice")?.text.trim() ?? null,
            staff: staff === undefined ? null : Number(staff),
            fingering,
          };
          notes.push(note);
          if (ties.includes("start")) tied.set(pitch, note);
        } else if (element.name === "direction") {
          let metronome: boolean = false;
          const tick: number = at();
          if (first(element, "offset") !== undefined)
            report("directionOffset", tick, "the direction's <offset> is not applied; it is placed where it is written");
          for (const type of all(element, "direction-type"))
            for (const mark of all(type, "metronome")) {
              const units: readonly IElement[] = mark.children.filter(({ name }) => name === "beat-unit");
              if (units.length !== 1) {
                report("metricModulation", tick, "a metronome mark with more than one beat unit is not read as a tempo");
                continue;
              }
              const rawMinute: string = first(mark, "per-minute")?.text.trim() ?? "";
              if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][+-]?\d+)?$/u.test(rawMinute)) continue;
              const minute: number = Number(rawMinute);
              // Detect numeric conversion overflow of the MusicXML metronome tempo.
              if (Math.abs(minute) === Infinity) continue;
              const dots: number = mark.children.filter(({ name }) => name === "beat-unit-dot").length;
              const beat: number | undefined = BEATS[units[0]!.text.trim()];
              if (beat === undefined)
                throw new Error(`Part ${track} has a metronome beat unit "${units[0]!.text.trim()}" at tick ${tick}.`);
              tempos.push({ tick, order: order++, secondsPerQuarter: perQuarter(minute, beat * (2 - 0.5 ** dots), track, tick) });
              metronome = true;
            }
          if (!metronome)
            for (const sound of all(element, "sound")) tempo(sound, tick);
          for (const sound of all(element, "sound")) jumps(sound, tick);
        } else if (element.name === "sound") {
          tempo(element, at());
          jumps(element, at());
        } else if (element.name === "barline") {
          if (first(element, "repeat") !== undefined || first(element, "ending") !== undefined)
            report("repeat", at(), "a repeat or ending is kept as written, not expanded");
        }
      }
      const length: number = filled ? highest : (bar ?? 0);
      // The first part's measures are the score's bars; a short first one is
      // a pickup (`padAsAnacrusis`).
      if (track === 0 && meter !== null && bar !== null)
        bars.push({ tick: start, length, ...meter, padding: index === 0 && length < bar ? bar - length : 0 });
      start += length;
    }

    /** A `sound`'s `tempo`, in quarter notes per minute. */
    function tempo(sound: IElement, tick: number): void {
      const value: string | undefined = sound.attributes.tempo;
      if (value === undefined) return;
      tempos.push({ tick, order: order++, secondsPerQuarter: perQuarter(Number(value), 1, track, tick) });
    }

    /** A `sound`'s jumps, which are not taken. */
    function jumps(sound: IElement, tick: number): void {
      if (JUMPS.some((name: string): boolean => sound.attributes[name] !== undefined))
        report("repeat", tick, "a da capo, dal segno, fine or coda jump is kept as written, not taken");
    }
  });

  tempos.sort((a, b): number => a.tick - b.tick || a.order - b.order);
  meters.sort((a, b): number => a.tick - b.tick);
  const map: IScoreTempoMap = prepareScoreTempoMap(division, tempos);
  if (map.missing !== null) unsupported.push(map.missing);
  const beats: IAutoMovieDecodedScore.IBeat[] = placeScoreBeats(division, bars, map.seconds, (bar: IScoreBar, reason: string): void => {
    unsupported.push({ kind: "meter", track: 0, tick: bar.tick, reason });
  });
  return {
    format: "musicxml",
    division,
    tempos: map.tempos,
    meters,
    beats,
    notes: notes
      .sort((a, b): number => a.onset - b.onset || a.track - b.track || a.pitch - b.pitch)
      .map((note): IAutoMovieDecodedScore.INote => {
        const begin: number | null = map.seconds(note.onset);
        return {
          ...note,
          seconds: begin === null ? null : { start: begin, end: map.seconds(note.onset + note.duration)! },
        };
      }),
    unsupported,
  };
}

/** Quarter notes in each MusicXML note type, as music21's `typeToDuration`. */
const BEATS: Readonly<Record<string, number>> = {
  maxima: 32, long: 16, breve: 8, whole: 4, half: 2, quarter: 1, eighth: 0.5,
  "16th": 1 / 4, "32nd": 1 / 8, "64th": 1 / 16, "128th": 1 / 32,
  "256th": 1 / 64, "512th": 1 / 128, "1024th": 1 / 256,
};

/** Semitones of each step above C. */
const STEPS: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** `sound` attributes that jump elsewhere in the score. */
const JUMPS: readonly string[] = ["dacapo", "dalsegno", "fine", "tocoda", "segno", "coda"];

/** A note being read, whose duration grows by the notes tied to it. */
type IDraft = {
  -readonly [K in keyof Omit<IAutoMovieDecodedScore.INote, "seconds">]: IAutoMovieDecodedScore.INote[K];
};

/** One XML element with its text. */
interface IElement {
  readonly name: string;
  readonly attributes: Readonly<Record<string, string>>;
  readonly children: IElement[];
  text: string;
}

/** Parse the document into elements; saxes throws on malformed XML. */
function parse(text: string): IElement {
  const parser: SaxesParser = new SaxesParser();
  const stack: IElement[] = [];
  let root: IElement | undefined;
  parser.on("opentag", (tag): void => {
    const element: IElement = {
      name: tag.name,
      attributes: { ...(tag.attributes as Record<string, string>) },
      children: [],
      text: "",
    };
    if (stack.length === 0) root = element;
    else stack[stack.length - 1]!.children.push(element);
    stack.push(element);
  });
  parser.on("text", (chunk: string): void => {
    const top: IElement | undefined = stack[stack.length - 1];
    if (top !== undefined) top.text += chunk;
  });
  parser.on("closetag", (): void => {
    stack.pop();
  });
  parser.write(text).close();
  if (root === undefined) throw new Error("The MusicXML document has no root element.");
  return root;
}

/** The children of an element with a name. */
function all(element: IElement, name: string): IElement[] {
  return element.children.filter((child: IElement): boolean => child.name === name);
}

/** The first child of an element with a name. */
function first(element: IElement, name: string): IElement | undefined {
  return element.children.find((child: IElement): boolean => child.name === name);
}

/** A `divisions` value, a positive whole number. */
function divisionsOf(element: IElement): number {
  const value: number = Number(element.text.trim());
  if (!Number.isInteger(value) || value < 1)
    throw new Error(`The divisions "${element.text.trim()}" are not a positive whole number.`);
  return value;
}

/** Seconds per quarter note at a positive tempo of `beat` quarter notes. */
function perQuarter(minute: number, beat: number, track: number, tick: number): number {
  if (minute <= 0 || minute === Infinity)
    throw new Error(`Part ${track} sets a tempo of ${minute} at tick ${tick}; it must be positive.`);
  return 60 / minute / beat;
}

/** Least common multiple of two positive whole numbers. */
function lcm(a: number, b: number): number {
  let x: number = a;
  let y: number = b;
  while (y !== 0) [x, y] = [y, x % y];
  return (a / x) * b;
}
