import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieDecodedScore,
  IAutoMovieScore,
} from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import type { IScoreBar } from "../score/IScoreBar";
import type { IScoreMeter } from "../score/IScoreMeter";
import type { IScoreReading } from "../score/IScoreReading";
import type { IScoreRepeat } from "../score/IScoreRepeat";
import type { IScoreTempoMap } from "../score/IScoreTempoMap";
import { finishScore } from "../score/finishScore";
import { partitionScoreBeats } from "../score/partitionScoreBeats";
import { placeScoreBeats } from "../score/placeScoreBeats";
import { playScoreBars } from "../score/playScoreBars";
import { prepareScoreTempoMap } from "../score/prepareScoreTempoMap";
import type { IMusicXmlPart } from "./IMusicXmlPart";
import type { IXmlElement } from "./IXmlElement";
import { finiteNumber } from "./finiteNumber";
import { leastCommonMultiple } from "./leastCommonMultiple";
import { listMusicXmlParts } from "./listMusicXmlParts";
import { parseXml } from "./parseXml";
import { readMusicXmlInstruments } from "./readMusicXmlInstruments";
import { readMusicXmlRepeats } from "./readMusicXmlRepeats";
import { readMusicXmlTime } from "./readMusicXmlTime";
import { xmlChildren } from "./xmlChildren";
import { xmlText } from "./xmlText";

/**
 * Read an uncompressed MusicXML document into a score on one tick grid.
 *
 * Tracks per-part `divisions`, divides `duration` by them, applies `backup`
 * (clamped at measure start) and `forward`, keeps `chord` notes at the first
 * note's offset, treats `grace` notes as zero duration, resolves `metronome`
 * and `sound tempo` indications, computes seconds per quarter note, and pads a
 * short opening pickup measure as an anacrusis. A measure starts at one tick in all
 * parts and lasts as long as the part that fills it furthest, or its meter's count
 * where none does.
 *
 * @reference [music21](https://github.com/cuthbertLab/music21): MusicXML measure, duration and tempo parsing
 *
 * A height is `12 * (octave + 1)` plus the step and `alter` in semitones,
 * middle C 60, moved by the part's `transpose` to where it sounds.
 *
 * Where music21 keeps each tied note apart, this reader sounds a note tied to
 * the last one of its height in its part as one note, as the MusicXML `tie`
 * element marks a tie for playback. A tick divides a quarter note by the least
 * number that makes every `divisions` and every count of a meter whole.
 *
 * A part that breaks the format is told in `findings`. As in music21, a tempo that is
 * not positive is skipped. A `divisions` that is no positive whole number is skipped,
 * and without one before it a duration counts quarter notes. A duration off the grid
 * goes to the nearest tick, and a note without a height or a kind leaves its time empty.
 *
 * @reference [music21](https://github.com/cuthbertLab/music21): the timing of parts and
 * measures
 * @throws {Error} On malformed XML or a root that is no score.
 */
export function decodeMusicXmlScore(
  text: string,
  options: IAutoMovieScore.IOptions,
): IScoreReading {
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  const parts: readonly IMusicXmlPart[] = listMusicXmlParts(parseXml(text));

  let division: number = 1;
  for (const { measures } of parts)
    for (const measure of measures)
      for (const attributes of xmlChildren(measure, "attributes"))
        for (const element of xmlChildren(attributes, "divisions")) {
          const next: number = leastCommonMultiple(
            division,
            divisionsOf(element) ?? 1,
          );
          if (!Number.isSafeInteger(next) || next <= 0)
            throw new Error(
              `MusicXML divisions exceed the safe integer range (${next}).`,
            );
          division = next;
        }
  for (const { measures } of parts)
    for (const measure of measures)
      for (const attributes of xmlChildren(measure, "attributes"))
        for (const time of xmlChildren(attributes, "time")) {
          // The least multiple that makes a count, 4 / denominator quarters, whole.
          const read: ReturnType<typeof readMusicXmlTime> = readMusicXmlTime(
            time,
          );
          if (read !== null) {
            const scaled: number = 4 * division;
            const next: number = leastCommonMultiple(scaled, read.denominator);
            if (
              !Number.isSafeInteger(scaled) ||
              !Number.isSafeInteger(next) ||
              next <= 0
            )
              throw new Error(
                `MusicXML divisions and time signature denominator ${read.denominator} exceed the safe integer range.`,
              );
            division = next / 4;
          }
        }

  const tempos: { tick: number; order: number; secondsPerQuarter: number }[] =
    [];
  const meters: IAutoMovieScore.IMeter[] = [];
  const notes: IDraft[] = [];
  const unsupported: IAutoMovieDecodedScore.IUnsupported[] = [];
  const bars: IScoreBar[] = [];
  let order: number = 0;

  const readers: readonly MeasureReader[] = parts.map((
    { declaration, measures }: IMusicXmlPart,
    track: number,
  ): MeasureReader => {
    let path: string = `part[${track}]`;
    const tell = (reason: string): void => {
      findings.push({ path, reason });
    };
    if (declaration === null)
      tell("The part list has no entry for this part. It was read without one.");
    const instruments: Map<string, IAutoMovieScore.IInstrument> =
      readMusicXmlInstruments(declaration, tell);
    const transposed: Map<string | undefined, number> = new Map();
    const tied: Map<string, IDraft> = new Map();
    let scale: number | null = null;
    let meter: IScoreMeter | null = null;
    const report = (
      kind: IAutoMovieDecodedScore.IUnsupported["kind"],
      tick: number,
      reason: string,
    ): void => {
      unsupported.push({ kind, track, tick, reason });
    };
    /** A written number, or 0 for a text that is none. */
    const numeric = (text: string, what: string): number => {
      const value: number | null = finiteNumber(text);
      if (value === null)
        tell(`The ${what} "${text}" is no number. It was read as 0.`);
      return value ?? 0;
    };
    const amount = (value: string, what: string): number => {
      if (scale === null) {
        tell(
          `The ${what} stands before any <divisions>. It was counted in quarter notes, as is all up to the next <divisions>.`,
        );
        scale = division;
      }
      return numeric(value, what) * scale;
    };
    /** What a grace note says of its time, with a time of its own in ticks. */
    const graceOf = (
      stated: Readonly<Record<string, string>>,
    ): Readonly<Record<string, string>> => {
      const made: string | undefined = stated["make-time"];
      return made === undefined
        ? stated
        : { ...stated, "make-time": String(amount(made, "time of a grace note")) };
    };
    const ticksOf = (value: string | null, what: string): number => {
      if (value === null) {
        tell(`A ${what} has no duration. It was read with none.`);
        return 0;
      }
      const exact: number = amount(value, `${what} duration`);
      const found: number = Math.max(0, Math.round(exact));
      if (found !== exact)
        tell(
          `The ${what} duration "${value}" is not a whole number of divisions from 0 on. It was read as ${found} of ${division} ticks per quarter note.`,
        );
      return found;
    };
    const ticks = (element: IXmlElement, what: string): number =>
      ticksOf(xmlText(element, "duration"), what);

    return (index: number, start: number): IReadMeasure | null => {
      const measure: IXmlElement | undefined = measures[index];
      if (measure === undefined) return null;
      path = `part[${track}].measure[${index}]`;
      let offset: number = 0;
      let extent: number | null = null;
      let chordOnset: number = 0;
      for (const element of measure.children) {
        const tick: number = start + offset;
        if (element.name === "attributes") {
          for (const divisions of xmlChildren(element, "divisions")) {
            const value: number | null = divisionsOf(divisions);
            if (value !== null) scale = division / value;
            else
              tell(
                `The divisions "${divisions.text.trim()}" are not a positive whole number. They were ignored.`,
              );
          }
          for (const transpose of xmlChildren(element, "transpose"))
            transposed.set(
              transpose.attributes.number,
              numeric(xmlText(transpose, "chromatic") ?? "0", "transposition") +
                12 *
                  numeric(
                    xmlText(transpose, "octave-change") ?? "0",
                    "octave change",
                  ),
            );
          for (const time of xmlChildren(element, "time")) {
            meter = meterOf(time, tick);
            if (meter === null) {
              if (xmlChildren(time, "senza-misura").length === 0)
                report("meter", tick, "the time signature is not a fraction of whole numbers");
              continue;
            }
            const { numerator, denominator, groups, ambiguous }: IScoreMeter = meter;
            if (
              !meters.some(
                (other: IAutoMovieScore.IMeter): boolean =>
                  other.tick === tick &&
                  other.numerator === numerator &&
                  other.denominator === denominator,
              )
            )
              meters.push({ tick, numerator, denominator, groups, ambiguous });
          }
        } else if (element.name === "backup") {
          offset = Math.max(offset - ticks(element, "backup"), 0);
        } else if (element.name === "forward") {
          offset += ticks(element, "forward");
          extent = Math.max(extent ?? 0, offset);
        } else if (element.name === "note") {
          let chord: boolean = false;
          let rest: boolean = false;
          let cue: boolean = false;
          let grace: IXmlElement | undefined;
          let durationText: string | null = null;
          let staff: string | null = null;
          let pitched: IXmlElement | undefined;
          let unpitched: IXmlElement | undefined;
          let instrument: IXmlElement | undefined;
          let voice: string | null = null;
          const marks: IAutoMovieScore.IMark[] = [];
          let tieStart: boolean = false;
          let tieStop: boolean = false;
          for (const child of element.children) {
            switch (child.name) {
              case "chord":
                chord = true;
                break;
              case "rest":
                rest = true;
                break;
              case "cue":
                cue = true;
                break;
              case "grace":
                if (grace === undefined) grace = child;
                break;
              case "duration":
                if (durationText === null) durationText = child.text.trim();
                break;
              case "staff":
                if (staff === null) staff = child.text.trim();
                break;
              case "pitch":
                if (pitched === undefined) pitched = child;
                break;
              case "unpitched":
                if (unpitched === undefined) unpitched = child;
                break;
              case "instrument":
                if (instrument === undefined) instrument = child;
                break;
              case "voice":
                if (voice === null) voice = child.text.trim();
                break;
              case "notations":
                for (const notation of child.children)
                  marks.push(markOf(notation));
                break;
              case "tie":
                if (child.attributes.type === "start") tieStart = true;
                else if (child.attributes.type === "stop") tieStop = true;
                break;
              default:
                break;
            }
          }
          const onset: number = chord ? chordOnset : offset;
          const duration: number =
            grace === undefined ? ticksOf(durationText, "note") : 0;
          if (!chord) {
            chordOnset = offset;
            offset += duration;
          }
          extent = Math.max(extent ?? 0, onset + duration);
          if (rest) continue;

          const at: number = start + onset;
          const height: number | null =
            pitched === undefined ? null : heightOf(pitched);
          if (unpitched === undefined && height === null) {
            tell(
              pitched === undefined
                ? `The note at tick ${at} is neither pitched, unpitched nor a rest. It was left out.`
                : `The note at tick ${at} lacks a step from A to G, a whole octave or a numeric alteration. It was left out.`,
            );
            continue;
          }
          const id: string | undefined = instrument?.attributes.id;
          const octave: string | null =
            unpitched === undefined ? null : xmlText(unpitched, "display-octave");
          const note: IDraft = {
            track,
            channel: null,
            pitch:
              height === null
                ? null
                : height +
                  (transposed.get(staff ?? "1") ?? transposed.get(undefined) ?? 0),
            display:
              unpitched === undefined
                ? null
                : {
                    step: xmlText(unpitched, "display-step"),
                    octave: octave === null ? null : finiteNumber(octave),
                  },
            instrument:
              id === undefined
                ? null
                : (instruments.get(id) ?? { id, name: null, key: null }),
            grace: grace === undefined ? null : graceOf(grace.attributes),
            ...(grace !== undefined && chord ? { chord } : {}),
            cue,
            marks,
            velocity: null,
            onset: at,
            duration,
            voice,
            staff: staff === null ? null : finiteNumber(staff),
          };
          if (note.grace === null && !note.cue && (tieStop || tieStart)) {
            const displayPart: string =
              note.display === null
                ? "n"
                : `${note.display.step === null ? "n" : `${note.display.step.length}:${note.display.step}`}|${note.display.octave === null ? "n" : note.display.octave}`;
            const key: string = `${note.pitch === null ? "n" : note.pitch}|${displayPart}|${id === undefined ? "u" : `${id.length}:${id}`}`;
            if (tieStop) {
              const held: IDraft | undefined = tied.get(key);
              if (held !== undefined && held.onset + held.duration === at) {
                held.duration += duration;
                for (const mark of note.marks) held.marks.push(mark);
                if (!tieStart) tied.delete(key);
                continue;
              }
            }
            if (tieStart) tied.set(key, note);
          }
          notes.push(note);
        } else if (element.name === "direction") {
          const place: number = moved(tick, xmlChildren(element, "offset")
            .find(({ attributes }: IXmlElement): boolean => attributes.sound === "yes"));
          let metronome: boolean = false;
          for (const type of xmlChildren(element, "direction-type"))
            for (const mark of xmlChildren(type, "metronome")) {
              const units: readonly IXmlElement[] = xmlChildren(mark, "beat-unit");
              if (units.length !== 1) {
                report("metricModulation", place, "a metronome mark with more than one beat unit is not read as a tempo");
                continue;
              }
              const dots: number = xmlChildren(mark, "beat-unit-dot").length;
              const unit: string = units[0]!.text.trim();
              const beat: number | undefined = Object.hasOwn(BEATS, unit)
                ? BEATS[unit]
                : undefined;
              if (beat === undefined)
                tell(`The metronome mark at tick ${tick} has the beat unit "${unit}", which is no note value. It was ignored.`);
              else
                metronome =
                  addTempo(
                    xmlText(mark, "per-minute") ?? "",
                    beat * (2 - AutoMovieGeometryMath.pow(0.5, dots)),
                    place,
                  ) || metronome;
            }
          if (!metronome)
            for (const sound of xmlChildren(element, "sound"))
              tempo(sound, xmlChildren(sound, "offset").length === 0 ? place : tick);
        } else if (element.name === "sound") tempo(element, tick);
      }
      return { extent, meter, name: measure.attributes.number ?? null };
    };

    /** A `sound`'s `tempo`, in quarter notes per minute. */
    function tempo(sound: IXmlElement, tick: number): void {
      const value: string | undefined = sound.attributes.tempo;
      if (value === undefined) return;
      addTempo(value, 1, moved(tick, xmlChildren(sound, "offset")[0]));
    }

    /** Sets a tempo in beats of some quarter notes. False for one that is not positive. */
    function addTempo(perMinute: string, beat: number, tick: number): boolean {
      const minute: number | null = finiteNumber(perMinute);
      if (minute === null || minute <= 0) {
        tell(`The tempo "${perMinute}" at tick ${tick} is no positive number. It was ignored.`);
        return false;
      }
      tempos.push({ tick, order: order++, secondsPerQuarter: 60 / minute / beat });
      return true;
    }

    /**
     * The tick at which a direction plays. An offset of a direction moves its
     * print alone unless it says `sound="yes"`; that of a sound always plays.
     *
     * @reference W3C MusicXML 4.0, element `offset`, attribute `sound`
     */
    function moved(tick: number, offset: IXmlElement | undefined): number {
      if (offset === undefined) return tick;
      const exact: number = tick + amount(offset.text.trim(), "direction offset");
      const place: number = Math.max(0, Math.round(exact));
      if (place !== exact)
        report("directionOffset", place, `the direction plays at ${exact} ticks and is placed at the nearest one`);
      return place;
    }
  });

  const count: number = parts.reduce(
    (most: number, { measures }: IMusicXmlPart): number =>
      Math.max(most, measures.length),
    0,
  );
  let start: number = 0;
  for (let index: number = 0; index < count; ++index) {
    const tick: number = start;
    const read: IReadMeasure[] = readers.flatMap(
      (reader: MeasureReader): IReadMeasure[] => {
        const one: IReadMeasure | null = reader(index, tick);
        return one === null ? [] : [one];
      },
    );
    const meter: IScoreMeter | null =
      read.find(({ meter }: IReadMeasure): boolean => meter !== null)?.meter ??
      null;
    const bar: number | null =
      meter === null
        ? null
        : (meter.numerator * 4 * division) / meter.denominator;
    const extent: number | null = read.reduce(
      (most: number | null, { extent }: IReadMeasure): number | null =>
        extent === null ? most : Math.max(most ?? 0, extent),
      null,
    );
    const length: number = extent ?? bar ?? 0;
    bars.push({
      tick,
      length,
      name: read[0]!.name,
      beats: meter?.beats ?? null,
      denominator: meter?.denominator ?? 1,
      // A short first measure is a pickup (`padAsAnacrusis`).
      padding: index === 0 && bar !== null && length < bar ? bar - length : 0,
    });
    start += length;
  }

  const repeats: IScoreRepeat[] = readMusicXmlRepeats(
    parts,
    (track: number, bar: number, reason: string): void => {
      unsupported.push({ kind: "repeat", track, tick: bars[bar]!.tick, reason });
    },
  );
  const played: { bar: number; pass: number }[] = playScoreBars(
    repeats,
    (bar: number, reason: string): void => {
      unsupported.push({
        kind: "repeat",
        track: 0,
        tick: bars[bar]!.tick,
        reason,
      });
    },
  );
  tempos.sort((a, b): number => a.tick - b.tick || a.order - b.order);
  meters.sort((a, b): number => a.tick - b.tick);
  const map: IScoreTempoMap = prepareScoreTempoMap(division, tempos);
  if (map.missing !== null) unsupported.push(map.missing);
  const beats: IAutoMovieDecodedScore.IBeat[] = placeScoreBeats(
    division,
    bars,
    map.seconds,
    (bar: IScoreBar, reason: string): void => {
      unsupported.push({ kind: "meter", track: 0, tick: bar.tick, reason });
    },
  );
  return {
    ...finishScore(
      {
        format: "musicxml",
        clock: { type: "quarter", ticks: division },
        tempos: map.tempos,
        meters,
        bars,
        beats,
        notes,
        unsupported,
      },
      map.seconds,
      played,
    ),
    ...(findings.length === 0 ? {} : { findings }),
  };

  /** A `time` with its beats, or null when it is no fraction. */
  function meterOf(time: IXmlElement, tick: number): IScoreMeter | null {
    const read: ReturnType<typeof readMusicXmlTime> = readMusicXmlTime(time);
    if (read === null) return null;
    const { numerator, denominator, groups } = read;
    return partitionScoreBeats(
      numerator,
      denominator,
      groups,
      groups === null
        ? (options.grouping?.({ tick, numerator, denominator }) ?? null)
        : null,
      findings,
    );
  }
}

/** Quarter notes in each MusicXML note type, as music21's `typeToDuration`. */
const BEATS: Readonly<Record<string, number>> = {
  maxima: 32,
  long: 16,
  breve: 8,
  whole: 4,
  half: 2,
  quarter: 1,
  eighth: 0.5,
  "16th": 1 / 4,
  "32nd": 1 / 8,
  "64th": 1 / 16,
  "128th": 1 / 32,
  "256th": 1 / 64,
  "512th": 1 / 128,
  "1024th": 1 / 256,
};

/** Semitones of each step above C. */
const STEPS: Readonly<Record<string, number>> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

/** Reads the measure at an index of one part from a start tick, or null past its last one. */
type MeasureReader = (index: number, start: number) => IReadMeasure | null;

/** What one part says of the length of a measure. */
interface IReadMeasure {
  /** Ticks from its start to the end of its content, or null for one without any. */
  readonly extent: number | null;

  /** The meter in force, or null before the first one. */
  readonly meter: IScoreMeter | null;

  /** Its number as written. */
  readonly name: string | null;
}

/** A note being read, which grows by the notes tied to it. */
type IDraft = {
  -readonly [K in keyof Omit<IAutoMovieScore.INote, "seconds" | "marks">]: IAutoMovieScore.INote[K];
} & {
  marks: IAutoMovieScore.IMark[];
};

/** The written height of a `pitch` in semitones, middle C 60, or null for none. */
function heightOf(pitch: IXmlElement): number | null {
  const stepName: string = xmlText(pitch, "step") ?? "";
  const step: number | undefined = Object.hasOwn(STEPS, stepName)
    ? STEPS[stepName]
    : undefined;
  const octave: number | null = finiteNumber(xmlText(pitch, "octave") ?? "");
  const alter: number | null = finiteNumber(xmlText(pitch, "alter") ?? "0");
  if (
    step === undefined ||
    octave === null ||
    alter === null ||
    !Number.isInteger(octave)
  )
    return null;
  const height: number = 12 * (octave + 1) + step + alter;
  // The height of a huge octave can overflow.
  return Math.abs(height) === Infinity ? null : height;
}

/** One written mark with everything inside it. */
function markOf(element: IXmlElement): IAutoMovieScore.IMark {
  return {
    type: element.name,
    text: element.text.trim(),
    attributes: element.attributes,
    children: element.children.map(markOf),
  };
}

/** A `divisions` value, or null unless it is a positive whole number. */
function divisionsOf(element: IXmlElement): number | null {
  const value: number | null = finiteNumber(element.text);
  return value !== null && Number.isInteger(value) && value >= 1 ? value : null;
}
