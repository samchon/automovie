import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieScore } from "@automovie/interface";

import { finiteNumber } from "../musicxml/finiteNumber";
import type { IScoreDraft } from "./IScoreDraft";
import { listScoreVoices } from "./listScoreVoices";
import { planScoreOrnament } from "./planScoreOrnament";

/**
 * Play out the ornaments of the notes inside the time of each written note.
 *
 * A tremolo repeats its chord, or alternates two chords, at the note value that its marks
 * give. Every other ornament follows `planScoreOrnament`. A mark whose notes are not known
 * leaves the written note.
 *
 * @param notes Notes without grace notes.
 * @param ticks Ticks per quarter note.
 * @param tell Told how each ornament was read.
 */
export function playOrnaments(
  notes: readonly IScoreDraft[],
  ticks: number,
  tell: (note: IScoreDraft, reason: string) => void,
): IScoreDraft[] {
  const sourceOrder: Map<IScoreDraft, number> = new Map();
  for (let i: number = 0; i < notes.length; ++i)
    sourceOrder.set(notes[i]!, i);
  const reports: {
    readonly order: number;
    readonly note: IScoreDraft;
    readonly reason: string;
  }[] = [];
  const record = (note: IScoreDraft, reason: string): void => {
    reports.push({ order: sourceOrder.get(note) ?? 0, note, reason });
  };

  const played: Map<IScoreDraft, IScoreDraft[]> = new Map();
  for (const voice of listScoreVoices(notes)) {
    let byOnset: Map<number, IScoreDraft[]> | undefined;
    let byFloor: Map<number, IScoreDraft[]> | undefined;
    const ensureIndex = (): void => {
      if (byOnset !== undefined) return;
      byOnset = new Map();
      byFloor = new Map();
      for (let i: number = 0; i < voice.length; ++i) {
        const entry: IScoreDraft = voice[i]!;
        let list = byOnset.get(entry.onset);
        if (list === undefined) {
          list = [];
          byOnset.set(entry.onset, list);
        }
        list.push(entry);
        const bucket: number = Math.floor(entry.onset);
        let floorList = byFloor.get(bucket);
        if (floorList === undefined) {
          floorList = [];
          byFloor.set(bucket, floorList);
        }
        floorList.push(entry);
      }
    };
    for (const note of voice) {
      const mark: IAutoMovieScore.IMark | undefined = ornamentsOf(note).find(
        ({ type }): boolean => type === "tremolo",
      );
      if (mark === undefined || played.has(note)) continue;
      ensureIndex();
      const kind: string = mark.attributes.type ?? "single";
      const chord: IScoreDraft[] = byOnset!.get(note.onset) ?? [];
      const end: number = note.onset + note.duration;
      // Ends and onsets meet up to rounding, and written ones are whole ticks.
      const other: IScoreDraft[] = [];
      if (kind === "start") {
        const lowBucket: number = Math.floor(end - 0.5);
        const highBucket: number = Math.floor(end + 0.5);
        for (let b: number = lowBucket; b <= highBucket; ++b) {
          const bucketNotes = byFloor!.get(b);
          if (bucketNotes === undefined) continue;
          for (let i: number = 0; i < bucketNotes.length; ++i) {
            const candidate: IScoreDraft = bucketNotes[i]!;
            if (Math.abs(candidate.onset - end) < 0.5) other.push(candidate);
          }
        }
      }
      const strokes: number = finiteNumber(mark.text) ?? 0;
      const measured: boolean = kind !== "unmeasured" && strokes >= 1;
      if (!measured)
        record(note, "an unmeasured tremolo is played as one of three marks, in thirty-second notes");
      if ((kind === "start" && other.length === 0) || kind === "stop")
        record(note, "a tremolo between two notes lacks one of them; the other is repeated");
      const length: number = note.duration +
        Math.max(0, ...other.map(({ duration }): number => duration));
      let count: number = 1;
      if (length > 0) {
        let base: number = ticks;
        while (base > length) base /= 2;
        const stroke: number =
          base / AutoMovieGeometryMath.pow(2, measured ? strokes : UNMEASURED);
        count =
          Math.max(1 + Math.sign(other.length), Math.round(length / stroke));
      }
      for (const [side, members] of [chord, other].entries())
        for (const member of members) {
          const slots: ISlot[] = [];
          for (let i: number = side; i < count; i += other.length === 0 ? 1 : 2)
            slots.push({
              start: note.onset + (length * i) / count,
              end: note.onset + (length * (i + 1)) / count,
              offset: 0,
            });
          played.set(member, partsOf(member, slots));
        }
    }
  }

  const out: IScoreDraft[] = notes.flatMap((note): IScoreDraft[] => {
    const repeated: IScoreDraft[] | undefined = played.get(note);
    if (repeated !== undefined) return repeated;
    const marks: IAutoMovieScore.IMark[] = ornamentsOf(note).filter(
      ({ type, attributes }): boolean =>
        type !== "accidental-mark" &&
        !(type === "wavy-line" && attributes.type === "stop"),
    );
    if (note.cue || note.duration <= 0 || marks.length === 0) return [note];
    // A wavy line beside another mark only prolongs it.
    const mark: IAutoMovieScore.IMark =
      (marks.find(({ type }): boolean => type !== "wavy-line") ?? marks[0])!;
    const plan: ReturnType<typeof planScoreOrnament> = planScoreOrnament(mark);
    if (plan === null) {
      record(note, `the notes of the ornament "${mark.type}" are not known; the written note is read`);
      return [note];
    }
    const accidental: boolean = ornamentsOf(note).some(
      ({ type }): boolean => type === "accidental-mark",
    );
    if (accidental || mark.attributes["trill-step"] === undefined)
      record(note, `the ornament "${mark.type}" is played with ${plan.length} notes; its steps follow the mark and the defaults of MusicXML, not the key${accidental ? " or the accidental" : ""}`);
    return partsOf(
      note,
      plan.map(({ at, offset }, index): ISlot => ({
        start: note.onset + note.duration * at,
        end: note.onset + note.duration * (plan[index + 1]?.at ?? 1),
        offset,
      })),
    );
  });

  reports.sort((a, b): number => a.order - b.order);
  for (const report of reports) tell(report.note, report.reason);
  return out;
}

/** Marks of a tremolo that states none, the common number for one without a measure. */
const UNMEASURED: number = 3;

/** One sounding part of a written note. */
interface ISlot {
  start: number;
  end: number;

  /** Semitones above the written note. */
  offset: number;
}

function ornamentsOf(
  { marks }: Pick<IScoreDraft, "marks">,
): IAutoMovieScore.IMark[] {
  return marks
    .filter(({ type }): boolean => type === "ornaments")
    .flatMap(({ children }): readonly IAutoMovieScore.IMark[] => children);
}

/**
 * The parts of a note. The first at the written height keeps every mark but the ornament,
 * and the later ones keep how it is played. A neighbour has no mark of its own.
 */
function partsOf(note: IScoreDraft, slots: readonly ISlot[]): IScoreDraft[] {
  let first: boolean = true;
  return slots.map(({ start, end, offset }): IScoreDraft => {
    const marks: IAutoMovieScore.IMark[] = offset !== 0
      ? []
      : note.marks.filter(({ type }): boolean =>
          first ? type !== "ornaments" : type === "technical",
        );
    if (offset === 0) first = false;
    return {
      ...note,
      pitch: note.pitch === null ? null : note.pitch + offset,
      onset: start,
      duration: end - start,
      marks,
    };
  });
}
