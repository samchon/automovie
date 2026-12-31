import type {
  IAutoMovieDecodedScore,
  IAutoMovieScore,
} from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import type { IScoreBar } from "../score/IScoreBar";
import type { IScoreMeter } from "../score/IScoreMeter";
import type { IScoreReading } from "../score/IScoreReading";
import type { IScoreTempoMap } from "../score/IScoreTempoMap";
import { MAX_SCORE_BARS } from "../score/MAX_SCORE_BARS";
import { finishScore } from "../score/finishScore";
import { partitionScoreBeats } from "../score/partitionScoreBeats";
import { placeClockBars } from "../score/placeClockBars";
import { placeScoreBeats } from "../score/placeScoreBeats";
import { prepareScoreTempoMap } from "../score/prepareScoreTempoMap";
import type { IMidiChunk } from "./IMidiChunk";
import type { IMidiTrack } from "./IMidiTrack";
import { listMidiChunks } from "./listMidiChunks";
import { pairMidiKeys } from "./pairMidiKeys";
import { readMidiClock } from "./readMidiClock";
import { readMidiTrack } from "./readMidiTrack";

/**
 * Read each piece of a Standard MIDI File into a score on the file's ticks.
 *
 * Reads `MThd` and `MTrk` chunks, delta times, channel voice messages,
 * `0xF0`/`0xF7` system exclusive events and `0xFF` meta events with running
 * status, accumulates delta ticks into absolute ticks, and pairs each note-on
 * with the next note-off of its pitch and channel (treating velocity-0 note-on
 * as note-off). Seconds follow the tempo map of `prepareScoreTempoMap`.
 *
 * The tracks of format 2 are pieces of their own, and formats 0 and 1 hold one.
 * An unknown format is read as 1. Chunks of another type are skipped and a longer
 * header is read as far as it is known, as the Standard MIDI File 1.0
 * specification requires. Every track of the file is read, whatever number the
 * header states. Where music21 assumes a status of `0x90` for running status without
 * an earlier one and skips an event that it cannot read, this reader ends the track
 * there and tells it, since neither guess finds the next event. After a system
 * exclusive or meta event, running status is cancelled, as the specification
 * requires. A tempo is read from its microseconds per quarter note exactly, not
 * through a rounded BPM. A note-on with no note-off is reported in `unsupported`.
 *
 * What the file as a whole states wrongly is told with its first piece.
 *
 * @reference [music21](https://github.com/cuthbertLab/music21): the reading of chunks
 * and events
 * @throws {Error} On a file that does not start with an `MThd` chunk of six bytes or
 *   more, or a division without ticks.
 */
export function decodeMidiScores(
  bytes: Uint8Array,
  options: IAutoMovieScore.IOptions,
): IScoreReading[] {
  const [header, ...chunks]: IMidiChunk[] = listMidiChunks(bytes);
  if (header === undefined || header.id !== "MThd")
    throw new Error(
      `Expected a MThd chunk first, found ${header === undefined ? `only ${bytes.length} bytes` : `"${header.id}"`}.`,
    );
  if (header.end - header.start < 6)
    throw new Error("The MThd chunk must be at least 6 bytes long.");
  const view: DataView = new DataView(bytes.buffer, bytes.byteOffset);
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  const format: number = view.getUint16(header.start);
  if (format > 2)
    findings.push({
      path: "MThd",
      reason: `The file has format ${format}, and only 0, 1 and 2 exist. Its tracks were read as those of one piece, as in format 1.`,
    });
  const clock: IAutoMovieScore["clock"] = readMidiClock(
    view.getUint16(header.start + 4),
    findings,
  );
  const tracks: IMidiChunk[] = chunks.filter(
    ({ id }: IMidiChunk): boolean => id === "MTrk",
  );
  const stated: number = view.getUint16(header.start + 2);
  if (stated !== tracks.length)
    findings.push({
      path: "MThd",
      reason: `The header states ${stated} tracks, and the file has ${tracks.length}. Those of the file were read.`,
    });

  // A file without a track is an empty piece.
  const pieces: IPiece[] = [
    { tempos: [], meters: [], notes: [], unsupported: [], findings },
  ];
  // The meter last stated at each tick of the current piece. Tracks of one piece
  // often repeat it, and a repeat changes nothing.
  const metered: Map<number, IMidiTrack["meters"][number]> = new Map();
  tracks.forEach((chunk: IMidiChunk, track: number): void => {
    if (format === 2 && track > 0) {
      pieces.push({ tempos: [], meters: [], notes: [], unsupported: [], findings: [] });
      metered.clear();
    }
    const piece: IPiece = pieces[pieces.length - 1]!;
    const read: IMidiTrack = readMidiTrack(bytes, chunk, track, piece.findings);
    piece.tempos.push(...read.tempos);
    for (const meter of read.meters) {
      const last: IMidiTrack["meters"][number] | undefined = metered.get(meter.tick);
      if (
        last?.numerator === meter.numerator &&
        last.denominator === meter.denominator
      )
        continue;
      metered.set(meter.tick, meter);
      piece.meters.push(meter);
    }
    piece.unsupported.push(...read.unsupported);
    for (const note of pairMidiKeys(read.keys, track, piece.unsupported))
      piece.notes.push(note);
  });
  return pieces.map(scoreOf);

  /** Lay one piece out on the clock of the file. */
  function scoreOf(piece: IPiece): IScoreReading {
    const { notes, unsupported }: IPiece = piece;
    // The sort is stable, so events of one tick keep the order of the file.
    const changes: IMidiTrack["tempos"] = piece.tempos.sort(
      (a, b): number => a.tick - b.tick,
    );
    piece.meters.sort((a, b): number => a.tick - b.tick);
    const counted: (IScoreMeter & { tick: number })[] = piece.meters.map((
      { tick, numerator, denominator },
    ) => ({
      tick,
      ...partitionScoreBeats(
        numerator,
        denominator,
        null,
        options.grouping?.({ tick, numerator, denominator }) ?? null,
        piece.findings,
      ),
    }));
    const report = (tick: number, reason: string): void => {
      unsupported.push({ kind: "meter", track: null, tick, reason });
    };
    // Bars run from each meter to the next, the last to the last release.
    const last: number = notes.reduce(
      (end: number, note): number => Math.max(end, note.onset + note.duration),
      0,
    );
    let map: Pick<IScoreTempoMap, "tempos" | "seconds">;
    let bars: IScoreBar[];
    let beats: IAutoMovieDecodedScore.IBeat[];
    if (clock.type === "second") {
      const { numerator, denominator }: IAutoMovieScore.ISecondClock = clock;
      const seconds = (tick: number): number => (tick *
        denominator) /
        numerator;
      // A later tempo at the same tick replaces an earlier one.
      map = {
        tempos: changes
          .filter(({ tick }, i: number): boolean => changes[i + 1]?.tick !== tick)
          .map(({ tick, secondsPerQuarter }) => ({ tick, secondsPerQuarter, second: seconds(tick) })),
        seconds,
      };
      ({
        bars,
        beats,
      } = placeClockBars(numerator / denominator, map.tempos, counted, last, report));
    } else {
      const { ticks }: IAutoMovieScore.IQuarterClock = clock;
      const prepared: IScoreTempoMap = prepareScoreTempoMap(ticks, changes);
      if (prepared.missing !== null) unsupported.push(prepared.missing);
      map = prepared;
      bars = [];
      counted.forEach((
        { tick, numerator, denominator, beats: counts },
        i: number,
      ): void => {
        const until: number = counted[i + 1]?.tick ?? last;
        const length: number = (numerator * 4 * ticks) / denominator;
        if (!Number.isInteger(length)) {
          report(tick, `a bar of ${numerator}/${denominator} is not a whole number of ${ticks} ticks per quarter note`);
          return;
        }
        for (let at: number = tick; at < until; at += length) {
          if (bars.length >= MAX_SCORE_BARS) {
            report(
              at,
              `bar count exceeded the limit of ${MAX_SCORE_BARS} bars; later bars were left out`,
            );
            return;
          }
          bars.push({
            tick: at,
            length: Math.min(length, until - at),
            name: null,
            beats: counts,
            denominator,
            padding: 0,
          });
        }
      });
      beats =
        placeScoreBeats(ticks, bars, map.seconds, (
        bar: IScoreBar,
        reason: string,
      ): void => report(bar.tick, reason));
    }
    return {
      ...finishScore(
        {
          format: "midi",
          clock,
          tempos: map.tempos,
          meters: counted.map((
            { tick, numerator, denominator, groups, ambiguous },
          ): IAutoMovieScore.IMeter => ({
            tick, numerator, denominator, groups, ambiguous,
          })),
          bars,
          beats,
          notes,
          unsupported,
        },
        map.seconds,
        // A MIDI file writes its bars as they are played.
        bars.map((_, bar: number) => ({ bar, pass: 1 })),
      ),
      ...(piece.findings.length === 0 ? {} : { findings: piece.findings }),
    };
  }
}

/** What the tracks of one piece state. */
interface IPiece extends Omit<IMidiTrack, "keys"> {
  readonly notes: Omit<IAutoMovieScore.INote, "seconds">[];
  readonly findings: IAutoMovieGltfInspection.IFinding[];
}
